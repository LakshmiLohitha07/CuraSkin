from pydantic import BaseModel,EmailStr
from datetime import date
class UserCreate(BaseModel):
    name:str
    email:EmailStr
    password:str
class UserResponse(BaseModel):
    id:int
    name:str
    email:EmailStr
    role:str
    verification_status:str|None=None
    is_super_admin:bool=False
    phone_number:str|None=None
    date_of_birth:date|None=None
    profile_image:str|None=None
    is_2fa_enabled: bool = False
    class Config:
        from_attributes=True
class UserLogin(BaseModel):
    email:EmailStr
    password:str
class TokenResponse(BaseModel):
    access_token:str
    token_type:str
    user:UserResponse
class AdminCreate(BaseModel):
    name:str
    email:EmailStr
    password:str
class DermatologistCreate(BaseModel):
    name:str
    email:EmailStr
    password:str
    medical_registration_number:str
    medical_qualification:str
    clinic_name:str
class DermatologistResponse(BaseModel):
    id:int
    name:str
    email:EmailStr
    role:str
    verification_status:str
    medical_registration_number:str|None
    medical_qualification:str|None
    clinic_name:str|None
    certificate_path:str|None
    class Config:
        from_attributes=True
class DermatologistPublicResponse(BaseModel):
    id:int
    name:str
    medical_qualification:str|None
    clinic_name:str|None
class UserProfileUpdate(BaseModel):
    name:str
    email:EmailStr
    phone_number:str|None=None
    date_of_birth:date|None=None
class GoogleLoginRequest(BaseModel):
    credential:str 
class OTPVerify(BaseModel):
    otp:str
class TwoFactorLogin(BaseModel):
    token:str
    otp:str
class TwoFactorDisable(BaseModel):
    otp: str