from fastapi import APIRouter,Depends,HTTPException
from datetime import timezone,timedelta
from backend.database import SessionLocal
from backend.models.user import User
from backend.models.appointment import Appointment
from backend.auth import require_role,require_approved_dermatologist,get_current_user
from backend.schemas.user import DermatologistPublicResponse
from backend.schemas.appointment import AppointmentCreate,AppointmentResponse,RescheduleRequest,RescheduleResponse
router=APIRouter()
@router.get("/dermatologists",response_model=list[DermatologistPublicResponse])
def get_approved(current_user:dict=Depends(require_role("patient"))):
    db=SessionLocal()
    try:
        doctors=db.query(User).filter(User.role=="dermatologist",User.verification_status=="approved").all()
        return doctors
    finally:
        db.close()
@router.post("/book",response_model=AppointmentResponse)
def book_appointment(appointment_data:AppointmentCreate,current_user:dict=Depends(require_role("patient"))):
    db=SessionLocal()
    try:
        doctor=db.query(User).filter(User.id==appointment_data.dermatologist_id,User.role=="dermatologist",User.verification_status=="approved").first()
        if not doctor:
            raise HTTPException(status_code=404,detail="Approved dermatologist not found")
        new_appointment=Appointment(patient_id=current_user["user_id"],dermatologist_id=doctor.id,appointment_date=appointment_data.appointment_date,status="pending")
        db.add(new_appointment)
        db.commit()
        db.refresh(new_appointment)
        return {
        "id":new_appointment.id,
        "patient_id":new_appointment.patient_id,
        "dermatologist_id":new_appointment.dermatologist_id,
        "dermatologist_name":doctor.name,
        "appointment_date":new_appointment.appointment_date,
        "status":new_appointment.status,
        "created_at":new_appointment.created_at,
        "proposed_date":new_appointment.proposed_date,
        "rescheduled_by":new_appointment.rescheduled_by
    }
    finally:
        db.close()
@router.get("/my-appointments",response_model=list[AppointmentResponse])
def get_my_appointments(current_user:dict=Depends(require_role("patient"))):
    db=SessionLocal()
    try:
        appointments=db.query(Appointment,User.name.label("dermatologist_name"))\
            .join(User,Appointment.dermatologist_id==User.id)\
            .filter(Appointment.patient_id==current_user["user_id"]).all()
        return [
            {
                **appointment.__dict__,
                "dermatologist_name":dermatologist_name
            }
            for appointment,dermatologist_name in appointments
        ]
    finally:
        db.close()
@router.get("/doctor-appointments",response_model=list[AppointmentResponse])
def get_doctor_appointments(current_user:dict=Depends(require_approved_dermatologist)):
    db=SessionLocal()
    try:
        appointments=db.query(Appointment,User.name.label("dermatologist_name"))\
            .join(User,Appointment.dermatologist_id==User.id)\
            .filter(Appointment.dermatologist_id==current_user["user_id"]).all()
        return [
            {
                **appointment.__dict__,
                "dermatologist_name":dermatologist_name
            }
            for appointment,dermatologist_name in appointments
        ]
    finally:
        db.close()
@router.patch("/{appointment_id}/status")
def update_appointment_status(appointment_id:int,new_status:str,current_user:dict=Depends(require_approved_dermatologist)):
    db=SessionLocal()
    try:
        appointment=db.query(Appointment).filter(Appointment.id==appointment_id,Appointment.dermatologist_id==current_user["user_id"]).first()
        if not appointment:
            raise HTTPException(status_code=404,detail="Appointment not found")
        if appointment.status=="pending":
            if new_status not in ["confirmed","rejected"]:
                raise HTTPException(status_code=400,detail="Pending appointment can only be confirmed or rejected")
        elif appointment.status=="confirmed":
            if new_status!="completed":
                raise HTTPException(status_code=400,detail="Confirmed appointments can be marked completed")
        else:
            raise HTTPException(status_code=400,detail="Appointment status cannot be changed")
        appointment.status=new_status
        db.commit()
        db.refresh(appointment)
        return{"message":"Appointment status updated successfully","appointment":appointment}
    finally:
        db.close()
@router.patch("/{appointment_id}/cancel")
def cancel_appointment(appointment_id:int,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        appointment=db.query(Appointment).filter(Appointment.id==appointment_id).first()
        if not appointment:
            raise HTTPException(status_code=404,detail="Appointment not found")
        if current_user["role"]=="patient":
            if appointment.patient_id!=current_user["user_id"]:
                raise HTTPException(status_code=403,detail="you cannot cancel this appointment")
        elif current_user["role"]=="dermatologist":
            if appointment.dermatologist_id!=current_user["user_id"]:
                raise HTTPException(status_code=403,detail="you cannot cancel this appointment")
            doctor=db.query(User).filter(User.id==current_user["user_id"],User.verification_status=="approved").first()
            if not doctor:
                raise HTTPException(status_code=403,detail="your account is not approved")
        else:
            raise HTTPException(status_code=403,detail="you cannot cancel appointments")
        if appointment.status not in ["pending","confirmed"]:
            raise HTTPException(status_code=400,detail="This appointment cannot be cancelled")
        appointment.status="cancelled"
        appointment.cancelled_by=current_user["role"]
        db.commit()
        db.refresh(appointment)
        return{"message":"Appointment cancelled successfully","appointment":appointment}
    finally:
        db.close()
@router.patch("/{appointment_id}/reschedule")
def request_reschedule(appointment_id:int,request_data:RescheduleRequest,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        appointment=db.query(Appointment).filter(Appointment.id==appointment_id).first()
        if not appointment:
            raise HTTPException(status_code=404,detail="Appointment not found")
        if current_user["role"]=="patient":
            if appointment.patient_id!=current_user["user_id"]:
                raise HTTPException(status_code=403,detail="you cannot rechedule this appointment")
        elif current_user["role"]=="dermatologist":
            if appointment.dermatologist_id!=current_user["user_id"]:
                raise HTTPException(status_code=403,detail="you cannot reschedule this appointment")
            doctor=db.query(User).filter(User.id==current_user["user_id"],User.verification_status=="approved").first()
            if not doctor:
                raise HTTPException(status_code=404,detail="your account is not approved")
        else:
            raise HTTPException(status_code=403,detail="you cannot reschedule appointments")
        if appointment.status!="confirmed":
            raise HTTPException(status_code=400,detail="only confirmed appointments can be rescheduled")
        proposed_date=request_data.proposed_date.astimezone(timezone(timedelta(hours=5,minutes=30))).replace(tzinfo=None)
        if proposed_date<=appointment.appointment_date:
            raise HTTPException(status_code=400,detail="New date must be different and should be in the future")     
        appointment.proposed_date=proposed_date
        appointment.rescheduled_by=current_user["role"]
        appointment.status="reschedule_requested"
        db.commit()
        db.refresh(appointment)
        return{"message":"Reschedule request sent successfully","appointment":appointment} 
    finally:
        db.close()  
@router.patch("/{appointment_id}/reschedule-response")
def respond_to_reschedule(appointment_id:int,response_data:RescheduleResponse,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        appointment=db.query(Appointment).filter(Appointment.id==appointment_id).first()
        if not appointment:
            raise HTTPException(status_code=404,detail="Appointment not found")
        if current_user["role"]=="patient":
            if appointment.patient_id!=current_user["user_id"]:
                raise HTTPException(status_code=403,detail="you cannot respond to this request")
        elif current_user["role"]=="dermatologist":
            if appointment.dermatologist_id!=current_user["user_id"]:
                raise HTTPException(status_code=403,detail="you cannot respond to this request")
            doctor=db.query(User).filter(User.id==current_user["user_id"],User.verification_status=="approved").first()
            if not doctor:
                raise HTTPException(status_code=403,detail="your account is not approved")
        else:
            raise HTTPException(status_code=403,detail="you cannot respond to this request")
        if appointment.status!="reschedule_requested":
            raise HTTPException(status_code=400,detail="No reschedule request is pending")
        if appointment.rescheduled_by==current_user["role"]:
            raise HTTPException(status_code=403,detail="you cannot respond to ur own request")
        if response_data.action=="accept":
            appointment.appointment_date=appointment.proposed_date
            appointment.status="confirmed"
        else:
            appointment.status="cancelled"
        appointment.proposed_date=None
        appointment.rescheduled_by=None
        db.commit()
        db.refresh(appointment)
        return{"message":"reschedule request processed successfully","appointment":appointment}
    finally:
        db.close()