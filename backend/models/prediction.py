from sqlalchemy import Column,Integer,String,Float,DateTime,ForeignKey
from backend.database import Base
from datetime import datetime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
class Prediction(Base):
    __tablename__="predictions"
    id=Column(Integer, primary_key=True,index=True,nullable=False)
    patient_id=Column(Integer,ForeignKey("users.id"),nullable=False)
    image_path=Column(String(200),nullable=False)
    predicted_disease=Column(String(50),nullable=True)
    confidence=Column(Float,nullable=True)
    created_at=Column(DateTime,server_default=func.now(),nullable=False)
    results=relationship("PredictionResult",back_populates="prediction",cascade="all,delete-orphan")
class PredictionResult(Base):
    __tablename__="prediction_results"
    id=Column(Integer,primary_key=True,index=True)
    prediction_id=Column(Integer,ForeignKey("predictions.id",ondelete="CASCADE"),nullable=False)
    disease=Column(String(100),nullable=False)
    confidence=Column(Float,nullable=False)
    rank=Column(Integer,nullable=False)
    prediction=relationship("Prediction",back_populates="results")