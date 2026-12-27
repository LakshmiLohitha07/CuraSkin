# CuraSkin 🌿

**CuraSkin** is an AI-powered skin condition classification and dermatologist appointment management web application developed to explore the integration of machine learning with healthcare-oriented software solutions.

## ✨ Features

- **AI-Based Image Classification:** Upload skin images and receive model-generated classification predictions.
- **Patient Dashboard:** Manage appointments and view prediction history.
- **Dermatologist Dashboard:** Manage applications and patient appointments.
- **Appointment Management:** Book, cancel and reschedule dermatologist appointments.
- **Admin Dashboard:** Manage users, administrators and dermatologist applications.
- **Authentication & Authorization:** Login system with role-based access control.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLAlchemy |
| Machine Learning | TensorFlow, MobileNetV2 |
| Model Approach | Transfer Learning |

## 🧠 Machine Learning

CuraSkin uses a fine-tuned **MobileNetV2** architecture to classify images across seven selected skin-condition categories.

The model was trained using the **SCIN dataset** and integrated into the FastAPI backend for image-based predictions.

The model is experimental, with performance varying across categories. Further evaluation and improvement are ongoing.

## 📁 Project Structure

```text
CuraSkin/
├── backend/
│   ├── models/
│   ├── routes/
│   ├── schemas/
│   └── services/
├── frontend/
│   ├── admin/
│   ├── dermatologist/
│   ├── patient/
│   ├── css/
│   └── js/
├── ml/
│   └── skin_disease_model_finetuned_v1.keras
├── .gitignore
└── README.md
```

## 🎯 Project Objective

To develop an integrated web application combining machine learning, backend API development, database management and role-based user interfaces.

## ⚠️ Disclaimer

CuraSkin is an experimental academic project. Its predictions are not medical diagnoses and should not be used for clinical decision-making. Please consult a qualified dermatologist for medical concerns.

## 👩‍💻 Developed By

**Lakshmi Lohitha Boddu**