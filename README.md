
# CuraSkin – Skin Disease Detection System

CuraSkin is a web-based skin disease detection and dermatologist appointment management system. It combines machine learning with a web application to provide experimental skin-condition predictions and help patients manage dermatologist appointments.

## About the Project

CuraSkin allows patients to upload skin images and receive predictions from a trained deep learning model. It also provides appointment management features for patients and dermatologists, along with an admin dashboard for managing the platform.

## Features

### Patient
- Patient registration and login.
- Upload skin images for prediction.
- View predicted skin-condition results and confidence scores.
- View previous prediction history.
- Book dermatologist appointments.
- Manage appointments.

### Dermatologist
- Dermatologist dashboard.
- Manage appointment requests.
- View patient appointment details.
- Manage appointment schedules.

### Admin
- Admin dashboard.
- Manage patient accounts.
- Manage dermatologist accounts.
- Review dermatologist applications.
- Create administrator accounts.

## Supported Skin Conditions

The model is trained to classify images into seven categories:

1. Eczema
2. Allergic Contact Dermatitis
3. Insect Bite
4. Urticaria
5. Psoriasis
6. Folliculitis
7. Tinea

## Application Screenshots

### 1. Login Page
![Login Page](login%20image.png)

### 2. Patient Dashboard
![Patient Dashboard](patientdashboard.png)

### 3. Prediction
![Prediction](prediction.png)

### 4. Appointment Booking
![Appointment Booking](bookingappointment.png)

### 5. Dermatologist Dashboard
![Dermatologist Dashboard](dermatalogistdashboard.png)

### 6. Admin Dashboard
![Admin Dashboard](admindashboard.png)

## Technologies Used

### Frontend
- HTML
- CSS
- JavaScript

### Backend
- Python
- FastAPI
- SQLAlchemy

### Machine Learning
- TensorFlow
- Keras
- MobileNetV2
- NumPy
- Pillow (PIL)

### Database
- MySQL

## Machine Learning Model

CuraSkin uses a fine-tuned MobileNetV2-based deep learning model for image classification.

- Input image size: 224 × 224 pixels
- Image format: RGB
- Number of classes: 7
- Model format: Keras (`.keras`)

## Project Structure

```text
CuraSkin/
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── database.py
│   ├── auth.py
│   └── main.py
│
├── frontend/
│   ├── admin/
│   ├── dermatologist/
│   ├── patient/
│   ├── css/
│   ├── js/
│   └── index.html
│
├── ml/
│   └── skin_disease_model_finetuned_v1.keras
│
├── uploads/
├── README.md
└── requirements.txt
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/LakshmiLohitha07/CuraSkin.git
```

### 2. Navigate to the Project Directory

```bash
cd CuraSkin
```

### 3. Create a Virtual Environment

```bash
python -m venv venv
```

### 4. Activate the Virtual Environment

Windows:

```bash
venv\Scripts\activate
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

### 6. Run the Backend Locally

```bash
uvicorn backend.main:app --reload
```

The local backend API will be available at:

`http://127.0.0.1:8000`

Local API documentation:

`http://127.0.0.1:8000/docs`

### 7. Run the Frontend Locally

Open the frontend's `index.html` using a local development server, such as the VS Code Live Server extension.

### 8. Access the Deployed Application

- **Frontend:** https://curaskin-frontend.onrender.com
- **Backend API:** https://curaskin.onrender.com
- **API Documentation:** https://curaskin.onrender.com/docs

## Disclaimer

CuraSkin is an academic project developed for educational and experimental purposes. Its machine learning predictions are not medical diagnoses and should not be used for clinical decision-making. Always consult a qualified dermatologist for medical advice.

## Author

**Lakshmi Lohitha Boddu**