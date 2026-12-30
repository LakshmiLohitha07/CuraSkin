import os
import pyotp
import qrcode
import base64
from io import BytesIO
from fastapi import APIRouter,HTTPException,Depends,UploadFile,File,Body
from fastapi.responses import FileResponse
from pathlib import Path
from uuid import uuid4
from backend.auth import get_current_user,require_role
from backend.schemas.user import UserCreate,UserResponse,UserLogin,TokenResponse,UserProfileUpdate,GoogleLoginRequest,OTPVerify,TwoFactorLogin,TwoFactorDisable
from backend.models.user import User
from backend.database import SessionLocal
from backend.services.auth_service import(create_access_token,create_password_reset_token,verify_password_reset_token,create_2fa_token,verify_2fa_token)
from backend.services.email_service import send_password_reset_email
from google.oauth2 import id_token
from google.auth.transport import requests
from pwdlib import PasswordHash
password_hash=PasswordHash.recommended()
router=APIRouter()
PROFILE_IMAGE_DIR=Path(__file__).resolve().parents[2]/"uploads"/"profile_images"
PROFILE_IMAGE_DIR.mkdir(parents=True,exist_ok=True)
def complete_login(user):
    if user.is_2fa_enabled:
        return {
            "requires_2fa":True,
            "two_factor_token":create_2fa_token(user.id)
        }
    access_token=create_access_token({
        "user_id":user.id,
        "role":user.role
    })
    return {
        "access_token":access_token,
        "token_type":"bearer",
        "user":user
    }
@router.post("/google-login")
def google_login(data:GoogleLoginRequest):
    db=SessionLocal()
    try:
        client_id=os.getenv("GOOGLE_CLIENT_ID")
        if not client_id:
            raise HTTPException(status_code=500,detail="Google Login is not configured.")
        try:
            google_user=id_token.verify_oauth2_token(
                data.credential,
                requests.Request(),
                client_id)
        except Exception:
            raise HTTPException(status_code=401,detail="Invalid Google credential.")
        if not google_user.get("email_verified"):
            raise HTTPException(status_code=401,detail="Google email is not verified.")
        google_id=google_user.get("sub")
        email=google_user.get("email","").strip().lower()
        name=google_user.get("name") or email.split("@")[0]
        if not google_id or not email:
            raise HTTPException(status_code=400,detail="Google account information is incomplete.")
        user=db.query(User).filter(User.google_id==google_id).first()
        if not user:
            user=db.query(User).filter(User.email==email).first()
            if user:
                if user.google_id and user.google_id!=google_id:
                    raise HTTPException(status_code=409,detail="This email is linked to another Google account.")
                user.google_id=google_id
            else:
                user=User(
                    name=name[:30],
                    email=email,
                    password=password_hash.hash(str(uuid4())),
                    google_id=google_id,
                    role="patient"
                )
                db.add(user)
        try:
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            raise HTTPException(status_code=500,detail="Unable to complete Google Login.")
        return complete_login(user)
    finally:
        db.close()
@router.post("/register",response_model=UserResponse)
def register(user:UserCreate):
    db=SessionLocal()
    try:
        existing_user = db.query(User).filter(User.email==user.email).first()
        if existing_user:
            raise HTTPException(
                status_code=400,
                detail="Email already registered"
            )
        hashed_password=password_hash.hash(user.password)
        new_user=User(
            name=user.name,
            email=user.email,
            password=hashed_password,
            role="patient")
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    finally:
        db.close()
# @router.post("/login",response_model=TokenResponse)
# def login(user:UserLogin):
#     db=SessionLocal()
#     try:
#         existing_user=db.query(User).filter(User.email==user.email).first()
#         if not existing_user:
#             raise HTTPException( status_code=400,detail="Invalid email or password")
#         if not password_hash.verify(user.password,existing_user.password):
#             raise HTTPException(
#                 status_code=400,
#                 detail="Invalid email or password"
#             )
#         # if existing_user.role == "dermatologist" and existing_user.verification_status!="approved":
#         #         raise HTTPException(  status_code=403, detail="Your account is awaiting verification or has been rejected")
#         access_token=create_access_token({
#             "user_id":existing_user.id,
#             "role":existing_user.role
#         })
#         return{
#             "access_token":access_token,
#             "token_type":"bearer",
#             "user":existing_user
#         }
#     finally:
        # db.close()
@router.post("/login")
def login(user:UserLogin):
    db=SessionLocal()
    try:
        existing_user=db.query(User).filter(User.email==user.email).first()
        if not existing_user or not password_hash.verify(user.password,existing_user.password):
            raise HTTPException(status_code=400,detail="Invalid email or password")
        return complete_login(existing_user)
    finally:
        db.close()
@router.put("/profile",response_model=UserResponse)
def update_profile(profile:UserProfileUpdate,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if current_user["role"] not in ["patient","dermatologist","admin"]:
            raise HTTPException(status_code=403,detail="Access denied")
        if not user:
            raise HTTPException(status_code=404,detail="User not found")
        existing_user=db.query(User).filter(User.email==profile.email,User.id!=user.id).first()
        if existing_user:
            raise HTTPException(status_code=400,detail="Email already registered")
        user.name=profile.name
        user.email=profile.email
        user.phone_number=profile.phone_number
        user.date_of_birth=profile.date_of_birth
        db.commit()
        db.refresh(user)
        return user
    finally:
        db.close()
@router.get("/me",response_model=UserResponse)#decorator
def get_me(current_user:dict=Depends(get_current_user)):
   db=SessionLocal()
   try:
       user=db.query(User).filter(User.id==current_user["user_id"]).first()
       if not user:
           raise HTTPException(status_code=404,detail="User not found")
       return user
   finally:
         db.close()
@router.get("/admintest")
def admintest(current_user:dict=Depends(require_role("admin"))):
    return{"message":"welcome admin!"}
@router.post("/profile/photo")
async def upload_profile_photo(image:UploadFile=File(...),current_user:dict=Depends(get_current_user)):
    allowed_types={"image/jpeg":".jpg","image/png":".png"}
    if image.content_type not in allowed_types:
        raise HTTPException(status_code=400,detail="Only JPG and PNG images are allowed.")
    contents=await image.read()
    if len(contents)>5*1024*1024:
        raise HTTPException(status_code=400,detail="Image must be smaller than 5 MB.")
    if not contents:
        raise HTTPException(status_code=400,detail="Please select an image.")
    filename=f"{uuid4().hex}{allowed_types[image.content_type]}"
    file_path=PROFILE_IMAGE_DIR/filename
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user:
            raise HTTPException(status_code=404,detail="User not found")
        if current_user["role"] not in ["patient","dermatologist","admin"]:
            raise HTTPException(status_code=403,detail="Access denied")
        file_path.write_bytes(contents)
        user.profile_image=filename
        db.commit()
        return {"message":"Profile photo uploaded successfully."}
    finally:
        db.close()
@router.get("/profile/photo")
def get_profile_photo(current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if current_user["role"] not in ["patient","dermatologist","admin"]:
            raise HTTPException(status_code=403,detail="Access denied")
        if not user or not user.profile_image:
            raise HTTPException(status_code=404,detail="Profile photo not found")
        file_path=PROFILE_IMAGE_DIR/user.profile_image
        if not file_path.is_file():
            raise HTTPException(status_code=404,detail="Profile photo not found")
        return FileResponse(file_path)
    finally:
        db.close()
@router.post("/forgot-password")
async def forgot_password(email:str=Body(...,embed=True)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.email==email).first()
        message="If this email is registered, a password reset link will be sent."
        if not user:
            return {"message":message}
        reset_id=str(uuid4())
        user.reset_token_id=reset_id
        db.commit()
        token=create_password_reset_token(user.id,reset_id)
        reset_url=os.getenv(
            "FRONTEND_RESET_URL",
            "http://127.0.0.1:5500/frontend/reset-password.html"
        )
        reset_link=f"{reset_url}?token={token}"
        try:
            await send_password_reset_email(user.email,reset_link)
        except Exception as error:
            print("Password reset email error:",error)
            user.reset_token_id=None
            db.commit()
        return {"message":message}
    finally:
        db.close()
@router.post("/reset-password")
def reset_password(token:str=Body(...,embed=True),password:str=Body(...,embed=True)):
    if len(password)<8:
        raise HTTPException(status_code=400,detail="Password must contain at least 8 characters.")
    token_data=verify_password_reset_token(token)
    if not token_data:
        raise HTTPException(status_code=400,detail="Invalid or expired reset link.")
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==token_data["user_id"],User.reset_token_id==token_data["reset_token_id"]).first()
        if not user:
            raise HTTPException(status_code=400,detail="Invalid or expired reset link.")
        user.password=password_hash.hash(password)
        user.reset_token_id=None
        db.commit()
        return {"message":"Password reset successfully."}
    finally:
        db.close()
@router.post("/2fa/setup")
def setup_2fa(current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user:
            raise HTTPException(status_code=404,detail="User not found")
        if user.is_2fa_enabled:
            raise HTTPException(status_code=400,detail="2FA is already enabled.")
        secret=pyotp.random_base32()
        user.totp_pending_secret=secret
        db.commit()
        uri=pyotp.TOTP(secret).provisioning_uri(
            name=user.email,
            issuer_name="CuraSkin"
        )
        qr=qrcode.make(uri)
        buffer=BytesIO()
        qr.save(buffer,format="PNG")
        qr_base64=base64.b64encode(buffer.getvalue()).decode()
        return {
            "qr_code":f"data:image/png;base64,{qr_base64}",
            "message":"Scan this QR code using Google Authenticator."
        }
    finally:
        db.close()
@router.post("/2fa/enable")
def enable_2fa(data:OTPVerify,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user or not user.totp_pending_secret:
            raise HTTPException(status_code=400,detail="Please set up 2FA first.")
        totp=pyotp.TOTP(user.totp_pending_secret)
        if not totp.verify(data.otp,valid_window=1):
            raise HTTPException(status_code=400,detail="Invalid authenticator code.")
        user.totp_secret=user.totp_pending_secret
        user.totp_pending_secret=None
        user.is_2fa_enabled=True
        db.commit()
        return {"message":"Two-factor authentication enabled successfully."}
    finally:
        db.close()
@router.post("/2fa/verify-login",response_model=TokenResponse)
def verify_login_2fa(data:TwoFactorLogin):
    user_id=verify_2fa_token(data.token)
    if not user_id:
        raise HTTPException(status_code=401,detail="Invalid or expired login session.")
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==user_id).first()
        if not user or not user.is_2fa_enabled or not user.totp_secret:
            raise HTTPException(status_code=401,detail="2FA verification failed.")
        if not pyotp.TOTP(user.totp_secret).verify(data.otp,valid_window=1):
            raise HTTPException(status_code=401,detail="Invalid authenticator code.")
        access_token=create_access_token({
            "user_id":user.id,
            "role":user.role
        })
        return {
            "access_token":access_token,
            "token_type":"bearer",
            "user":user
        }
    finally:
        db.close()
@router.post("/2fa/disable")
def disable_2fa(
    data: TwoFactorDisable,
    current_user: dict = Depends(get_current_user)
):
    db = SessionLocal()
    try:
        user = db.query(User).filter(
            User.id == current_user["user_id"]
        ).first()

        if not user or not user.is_2fa_enabled or not user.totp_secret:
            raise HTTPException(
                status_code=400,
                detail="Two-factor authentication is not enabled."
            )

        if not pyotp.TOTP(user.totp_secret).verify(
            data.otp,
            valid_window=1
        ):
            raise HTTPException(
                status_code=400,
                detail="Invalid authenticator code."
            )

        user.is_2fa_enabled = False
        user.totp_secret = None
        user.totp_pending_secret = None
        db.commit()

        return {"message": "Two-factor authentication disabled successfully."}
    finally:
        db.close()