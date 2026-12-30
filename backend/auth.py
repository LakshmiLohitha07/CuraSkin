import jwt
from jwt.exceptions import InvalidTokenError
from fastapi import Depends,HTTPException,status
from fastapi.security import HTTPBearer,HTTPAuthorizationCredentials
from backend.database import SessionLocal
from backend.models.user import User
from backend.services.auth_service import SECRET_KEY,ALGORITHM
security=HTTPBearer()
def get_current_user(
    credentials:HTTPAuthorizationCredentials=Depends(security)):
    token=credentials.credentials
    try:
        payload=jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM])
        user_id=payload.get("user_id")
        role=payload.get("role")
        purpose=payload.get("purpose")
        if purpose!="access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials"
            ) 
        if user_id is None or role is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials")
        return{
        "user_id": user_id,
        "role": role}
    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
def require_role(required_role: str):#rolechecking authorization 
    def role_checker(current_user: dict = Depends(get_current_user)):
        if current_user["role"] != required_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to access this resource"
            )
        return current_user
    return role_checker
def require_super_adminn(current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user or user.role!="admin" or not user.is_super_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="only super admin can perform this action"
            )
        return current_user
    finally:
        db.close()
def require_approved_dermatologist(current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user or user.role!="dermatologist":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,detail="only dermatologists can access this resource")
        if user.verification_status!="approved":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,detail="your account is not approved")
        return current_user
    finally:
        db.close()
