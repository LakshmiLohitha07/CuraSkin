from sqlalchemy import Column,Integer,String,Boolean,Date
from backend.database import Base
class User(Base):
    __tablename__="users"
    id=Column(Integer,primary_key=True,index=True)
    name=Column(String(30),nullable=False)
    email=Column(String(40),unique=True,index=True,nullable=False)
    password=Column(String(255),nullable=False)
    role=Column(String(20),nullable=False,default="patient")
    is_super_admin=Column(Boolean,default=False,nullable=False)
    verification_status=Column(String(30),default="not_required",nullable=False)
    medical_registration_number=Column(String(50),nullable=True)
    medical_qualification=Column(String(40),nullable=True)
    clinic_name=Column(String(60),nullable=True)
    certificate_path=Column(String(255),nullable=True)
    phone_number=Column(String(15),nullable=True)
    date_of_birth=Column(Date,nullable=True)
    profile_image=Column(String(255),nullable=True)
    reset_token_id=Column(String(36),nullable=True)
    google_id=Column(String(255),unique=True,nullable=True)
    totp_secret=Column(String(255),nullable=True)
    totp_pending_secret=Column(String(255),nullable=True)
    is_2fa_enabled=Column(Boolean,default=False,nullable=False)