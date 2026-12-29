from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import Base, engine
from backend.models.user import User as UserModel
from backend.models.prediction import Prediction,PredictionResult
from backend.models.appointment import Appointment
from backend.routes.users import router as user_router
from backend.routes.admin import router as admin_router
from backend.routes.dermatologist import router as dermatologist_router
from backend.routes.predictions import router as predictons_router
from backend.routes.appointments import router as appointmemts_router
Base.metadata.create_all(bind=engine)
app=FastAPI(title="Skin disease detection system")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:5501",
        "http://localhost:5501",
        "https://curaskin-frontend.onrender.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
app.include_router(user_router,prefix="/users",tags=["Users"])
app.include_router(admin_router)
app.include_router(dermatologist_router,prefix="/dermatologist",tags=["Dermatologist"])
app.include_router(predictons_router,prefix="/predictions",tags=["Predictions"])
app.include_router(appointmemts_router,prefix="/appointments",tags=["Appointments"])
@app.get("/")
def home():
    return{"message":"Skin disease detection API is running!"}

