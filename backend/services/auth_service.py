from pwdlib import PasswordHash
import jwt
import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
load_dotenv()
SECRET_KEY=os.getenv("SECRET_KEY")
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTES=45
def create_access_token(data:dict):
    to_encode=data.copy()
    expire=datetime.now(timezone.utc)+timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode.update({"exp":expire})
    encoded_jwt=jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return encoded_jwt
def create_password_reset_token(user_id:int,reset_token_id:str):
    expire=datetime.now(timezone.utc)+timedelta(minutes=15)

    payload={
        "user_id":user_id,
        "reset_token_id":reset_token_id,
        "purpose":"password_reset",
        "exp":expire
    }

    return jwt.encode(payload,SECRET_KEY,algorithm=ALGORITHM)


def verify_password_reset_token(token:str):
    try:
        payload=jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        if payload.get("purpose")!="password_reset":
            return None

        return {
            "user_id":payload.get("user_id"),
            "reset_token_id":payload.get("reset_token_id")
        }

    except jwt.InvalidTokenError:
        return None
def create_access_token(data:dict):
    to_encode=data.copy()
    expire=datetime.now(timezone.utc)+timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode.update({
        "exp":expire,
        "purpose":"access"
    })
    encoded_jwt=jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return encoded_jwt
def create_2fa_token(user_id:int):
    expire=datetime.now(timezone.utc)+timedelta(minutes=5)
    payload={
        "user_id":user_id,
        "purpose":"two_factor",
        "exp":expire
    }
    return jwt.encode(payload,SECRET_KEY,algorithm=ALGORITHM)
def verify_2fa_token(token:str):
    try:
        payload=jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        if payload.get("purpose")!="two_factor":
            return None
        return payload.get("user_id")
    except jwt.InvalidTokenError:
        return None