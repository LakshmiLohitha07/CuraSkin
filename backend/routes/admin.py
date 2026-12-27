from fastapi import APIRouter,HTTPException,Depends
from fastapi.responses import FileResponse
from pathlib import Path
from backend.database import SessionLocal
from backend.models.user import User
from backend.schemas.user import UserResponse,AdminCreate,DermatologistResponse
from backend.auth import require_role,require_super_adminn
from pwdlib import PasswordHash
router=APIRouter()
passwordhash=PasswordHash.recommended()
@router.get("/users",response_model=list[UserResponse])
def get_allusers(current_user:dict=Depends(require_role("admin"))):
    db=SessionLocal()
    try:
        users=db.query(User).all()
        return users
    finally:
        db.close()
@router.post("/admins",response_model=UserResponse)
def create_admin(admin:AdminCreate,current_user:dict=Depends(require_super_adminn)):
    db=SessionLocal()
    try:
        existing_user=db.query(User).filter(User.email==admin.email).first()
        if existing_user:
            raise HTTPException(status_code=400,detail="Email already registered")
        hashed_password=passwordhash.hash(admin.password)
        new_admin=User(
            name=admin.name,
            email=admin.email,
            password=hashed_password,
            role="admin",
            is_super_admin=False
        )
        db.add(new_admin)
        db.commit()
        db.refresh(new_admin)
        return new_admin
    finally:
        db.close()
@router.get("/pending-dermatologists",response_model=list[DermatologistResponse])
def get_pending_dermatologists(current_user:dict=Depends(require_role("admin"))):
    db=SessionLocal()
    try:
        doctors=db.query(User).filter(User.role=="dermatologist",User.verification_status=="pending").all()
        return doctors
    finally:
        db.close()
@router.patch("/dermatologists/{doctor_id}/approve",response_model=DermatologistResponse)
def approve_dermatologist(doctor_id:int,current_user:dict=Depends(require_role("admin"))):
    db=SessionLocal()
    try:
        doctor=db.query(User).filter(User.id==doctor_id,User.role=="dermatologist").first()
        if not doctor:
            raise HTTPException(status_code=404,detail="Dermatologist not found")
        if doctor.verification_status!="pending":
            raise HTTPException(status_code=400,detail="Dermatologist application is not pending")
        doctor.verification_status="approved"
        db.commit()
        db.refresh(doctor)
        return doctor
    finally:
        db.close()
@router.patch("/dermatologists/{doctor_id}/reject",response_model=DermatologistResponse)
def reject_dermatologist(doctor_id:int,current_user:dict=Depends(require_role("admin"))):
    db=SessionLocal()
    try:
        doctor=db.query(User).filter(User.id==doctor_id,User.role=="dermatologist").first()
        if not doctor:
            raise HTTPException(status_code=404,detail="Dermatologist Not found")
        if doctor.verification_status!="pending":
            raise HTTPException(status_code=400,detail="Dermatologist application is not pending!")
        doctor.verification_status="rejected"
        db.commit()
        db.refresh(doctor)
        return doctor
    finally:
        db.close()
@router.get("/dermatologists/{doctor_id}/certificate")
def view_certificate(doctor_id:int,current_use:dict=Depends(require_role("admin"))):
    db=SessionLocal()
    try:
        doctor=db.query(User).filter(User.id==doctor_id,User.role=="dermatologist").first()
        if not doctor:
            raise HTTPException(status_code=404,detail="Dermatologist Not Found")
        if not doctor.certificate_path:
            raise HTTPException(status_code=400,detail="certificate not found")
        upload_dir=Path("uploads/certificates").resolve()
        file_path=Path(doctor.certificate_path).resolve()
        if upload_dir not in file_path.parents:
            raise HTTPException(status_code=403,detail="Invalid certificate path")
        return FileResponse(path=file_path,filename=file_path.name)
    finally:
        db.close()
@router.get("/admins",response_model=list[UserResponse])
def get_all_admins(current_user:dict=Depends(require_super_adminn)):
    db=SessionLocal()
    try:
        admins=db.query(User).filter(User.role=="admin").all()
        return admins
    finally:
        db.close()