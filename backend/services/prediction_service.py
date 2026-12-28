from pathlib import Path
from functools import lru_cache
import numpy as np
import tensorflow as tf
from PIL import Image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
BASE_DIR=Path(__file__).resolve().parents[2]
MODEL_PATH=BASE_DIR/"ml"/"skin_disease_model_finetuned_v1.keras"
CLASS_NAMES = [
    "Eczema",
    "Allergic Contact Dermatitis",
    "Insect Bite",
    "Urticaria",
    "Psoriasis",
    "Folliculitis",
    "Tinea"
]
@lru_cache(maxsize=1)
def load_model():
    return tf.keras.models.load_model(MODEL_PATH,compile=False)
def predict_skin_condition(image_path):
    model=load_model()
    image=Image.open(image_path).convert("RGB")
    image=image.resize((224,224))
    image_array=np.array(image,dtype=np.float32)
    image_array=preprocess_input(image_array)
    image_array=np.expand_dims(image_array,axis=0)
    predictions=model.predict(image_array,verbose=0)[0]
    # predicted_index=int(np.argmax(predictions))
    # predicted_disease=CLASS_NAMES[predicted_index]
    # confidence=float(predictions[predicted_index])
    top_indices=np.argsort(predictions)[::-1][:3]
    top_predictions=[]
    for index in top_indices:
        top_predictions.append({
            "disease":CLASS_NAMES[int(index)],"confidence":float(predictions[index])
        })
    return{"predicted_disease":top_predictions[0]["disease"],"confidence":top_predictions[0]["confidence"],"top_predictions":top_predictions}