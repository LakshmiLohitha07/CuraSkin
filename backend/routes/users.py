from fastapi import APIRouter,HTTPException,Depends
from backend.auth import get_current_user,require_role
from backend.schemas.user import UserCreate,UserResponse,UserLogin,TokenResponse
from backend.services.auth_service import create_access_token
from backend.models.user import User
from backend.database import SessionLocal
from pwdlib import PasswordHash
password_hash=PasswordHash.recommended()
router=APIRouter()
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
@router.post("/login",response_model=TokenResponse)
def login(user:UserLogin):
    db=SessionLocal()
    try:
        existing_user=db.query(User).filter(User.email==user.email).first()
        if not existing_user:
            raise HTTPException( status_code=400,detail="Invalid email or password")
        if not password_hash.verify(user.password,existing_user.password):
            raise HTTPException(
                status_code=400,
                detail="Invalid email or password"
            )
        # if existing_user.role == "dermatologist" and existing_user.verification_status!="approved":
        #         raise HTTPException(  status_code=403, detail="Your account is awaiting verification or has been rejected")
        access_token=create_access_token({
            "user_id":existing_user.id,
            "role":existing_user.role
        })
        return{
            "access_token":access_token,
            "token_type":"bearer",
            "user":existing_user
        }
    finally:
        db.close()
@router.get("/me")#decorator
def get_me(current_user:dict=Depends(get_current_user)):
    return current_user
@router.get("/admintest")
def admintest(current_user:dict=Depends(require_role("admin"))):
    return{"message":"welcome admin!"}