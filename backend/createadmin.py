from getpass import getpass
from pwdlib import PasswordHash
from backend.database import SessionLocal
from backend.models.user import User
passwordhash=PasswordHash.recommended()
def createadmin():
    name=input("Enter admin name:")
    email=input("Enter email:")
    password=getpass("Enter admin password:")
    confirmpassword=getpass("confirm admin password:")
    if password!=confirmpassword:
        print("passwords do not match")
        return
    db=SessionLocal()
    try:
        existing_user=db.query(User).filter(User.email==email).first()
        if existing_user:
            print("This email is already registered!")
            return
        hashedpassword=passwordhash.hash(password)
        new_admin=User(
            name=name,
            email=email,
            password=hashedpassword,
            role="admin",
            is_super_admin=True
        )
        db.add(new_admin)
        db.commit()
        print("Admin account created successfully")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
if __name__=="__main__":
    createadmin()