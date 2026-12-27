from fastapi import APIRouter,UploadFile,File,Depends,HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from uuid import uuid4 
from backend.database import SessionLocal
from backend.models.user import User
from backend.models.prediction import Prediction
from backend.auth import get_current_user
from backend.services.prediction_service import predict_skin_condition
router=APIRouter()
@router.post("/upload-image")
def upload_image(image:UploadFile=File(...),current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        user=db.query(User).filter(User.id==current_user["user_id"]).first()
        if not user or user.role!="patient":
            raise HTTPException(status_code=403,detail="only patients can upload images")
        allowed_extensions=[".png",".jpg",".jpeg"]
        extension=Path(image.filename).suffix.lower()
        if extension not in allowed_extensions:
            raise HTTPException(status_code=400,detail="only JPG,JPEG and PNG images are allowed")
        file_content=image.file.read()
        if len(file_content)>5*1024*1024:
            raise HTTPException(status_code=400,detail="Image size must be less than 5MB")
        upload_dir=Path("uploads/patient_images")
        upload_dir.mkdir(parents=True,exist_ok=True)
        filename=f"{uuid4().hex}{extension}"
        filepath=upload_dir/filename
        with open(filepath,"wb") as file:
            file.write(file_content)
        result=predict_skin_condition(filepath)
        new_prediction=Prediction(patient_id=user.id,image_path=str(filepath),predicted_disease=result["predicted_disease"],confidence=result["confidence"])
        db.add(new_prediction)
        db.commit()
        db.refresh(new_prediction)
        return{"message":"Image uploaded successfully","prediction_id":new_prediction.id,"predicted_disease":result["predicted_disease"],"confidence":result["confidence"],"disclaaimer":"Experimental model output,not a medical diagonsis"}
    finally:
        db.close()
@router.get("/history")
def prediction_hiistory(current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        predictions=db.query(Prediction).filter(Prediction.patient_id==current_user["user_id"]).all()
        return predictions
    finally:
        db.close()
@router.get("/image/{prediction_id}")
def view_prediction_history(prediction_id:int,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        prediction=db.query(Prediction).filter(Prediction.id==prediction_id,Prediction.patient_id==current_user["user_id"]).first()
        if not prediction:
            raise HTTPException(status_code=404,detail="Prediction not found")
        filepath=Path(prediction.image_path)
        extension=filepath.suffix.lower()
        media_types={".jpg":"image/jpeg",".png":"image/png",".jpeg":"images/jpeg"}
        if not filepath.is_file():
            raise HTTPException(status_code=404,detail="Image file not found")
        return FileResponse(path=filepath,media_type=media_types[extension])
    finally:
        db.close()
@router.get("/{prediction_id}")
def get_prediction_details(prediction_id:int,current_user:dict=Depends(get_current_user)):
    db=SessionLocal()
    try:
        prediction=db.query(Prediction).filter(Prediction.id==prediction_id,Prediction.patient_id==current_user["user_id"]).first()
        if not prediction:
            raise HTTPException(status_code=400,detail="Prediction not found")
        return prediction
    finally:
        db.close()