from pydantic import BaseModel
from datetime import datetime
from typing import Literal
class AppointmentCreate(BaseModel):
    dermatologist_id:int
    appointment_date:datetime
class AppointmentResponse(BaseModel):
    id:int
    patient_id:int
    dermatologist_id:int
    dermatologist_name:str
    appointment_date:datetime
    status:str
    created_at:datetime
    proposed_date:datetime|None=None
    rescheduled_by:str|None=None
    class Config:
        from_attributes=True
class RescheduleRequest(BaseModel):
    proposed_date: datetime
class RescheduleResponse(BaseModel):
    action:Literal["accept","reject"]
