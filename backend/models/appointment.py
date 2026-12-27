from sqlalchemy import Column,Integer,String,DateTime,ForeignKey
from sqlalchemy.sql import func
from backend.database import Base
class Appointment(Base):
    __tablename__="appointments"
    id=Column(Integer,primary_key=True,index=True)
    patient_id=Column(Integer,ForeignKey("users.id"),nullable=False)
    dermatologist_id=Column(Integer,ForeignKey("users.id"),nullable=False)
    appointment_date=Column(DateTime,nullable=False)
    status=Column(String(20),default="pending",nullable=False)
    created_at=Column(DateTime,server_default=func.now(),nullable=False)
    cancelled_by = Column(String(20), nullable=True)
    proposed_date = Column(DateTime, nullable=True)
    rescheduled_by = Column(String(20), nullable=True)