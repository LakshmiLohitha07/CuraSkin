from pydantic import BaseModel
class PredictionCreate(BaseModel):
    image_path:str
class PredictionResponse(BaseModel):
    id:int
    predicted_disease:str|None=None
    confidence:float|None=None
    image_path:str
    class Config:
        from_attributes=True