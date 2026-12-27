import os
from uuid import uuid4
from pathlib import Path
from fastapi import APIRouter,HTTPException,UploadFile,File,Form,Depends
from pydantic import EmailStr
from backend.schemas.user import UserResponse
from backend.models.user import User
from backend.database import SessionLocal
from backend.auth import get_current_user
from pwdlib import PasswordHash
router=APIRouter()
passwordhash=PasswordHash.recommended()
@router.post("/register",response_model=UserResponse)
def register_dermatologist(name:str=Form(...),
                           email:EmailStr=Form(...),
                           password:str=Form(...),
                           medical_registration_number:str=Form(...),
                           medical_qualification:str=Form(...),
                           clinic_name:str=Form(...),
                           certificate:UploadFile=File(...)):
    db=SessionLocal()
    try:
        existing_user=db.query(User).filter(User.email==email).first()
        if existing_user:
            raise HTTPException(status_code=400,detail="Email already registered")
        allowedextensions=[".pdf",".jpg",".png",".jpeg"]
        extension=Path(certificate.filename).suffix.lower()
        if extension not in allowedextensions:
            raise HTTPException(status_code=400,detail="Only PDF,PNG,JPG,JPEG files are allowed")
        file_content=certificate.file.read()
        if len(file_content)>5*1024*1024:
            raise HTTPException(status_code=400,detail="Certificate size must be below 5 MB")
        upload_dir=Path("uploads/certificates")
        upload_dir.mkdir(parents=True,exist_ok=True)
        filename=f"{uuid4().hex}{extension}"
        file_path=upload_dir/filename
        with open(file_path,"wb") as file:
            file.write(file_content)
        hashed_password=passwordhash.hash(password)
        new_doctor=User(
            name=name,
            email=email,
            password=hashed_password,
            role="dermatologist",
            verification_status="pending",
            medical_registration_number=medical_registration_number,
            medical_qualification=medical_qualification,
            clinic_name=clinic_name,
            certificate_path=str(file_path)
        )
        db.add(new_doctor)
        db.commit()
        db.refresh(new_doctor)
        return new_doctor
    finally:
        db.close()
@router.get("/application-status")
def application_status(current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user or user.role!="dermatologist":
            raise HTTPException(status_code=404,detail="Only dermatologists can cehck application status")
        if user.verification_status=="pending":
            message="Your application is awaiting admin verification."
        elif user.verification_status=="approved":
            message="Your application is approved.you can access the dermatologist dashboard."
        elif user.verification_status=="rejected":
            message="Your application has been rejected.please contact the adminstrator."
        else:
            message="unknown application status"
        return {"verification_status":user.verification_status,"message":message}
    finally:
        db.close()
    
        