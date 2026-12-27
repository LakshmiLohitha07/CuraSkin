from pydantic import BaseModel,EmailStr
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