from getpass import getpass
from sqlalchemy import create_engine, text, URL
from backend.database import engine as cloud_engine

# Connect to local MySQL
password = getpass("Local MySQL password: ")

local_engine = create_engine(URL.create(
    "mysql+pymysql",
    username="root",
    password=password,
    host="localhost",
    port=3306,
    database="skin_disease_db"
))

tables = ["users", "predictions", "prediction_results", "appointments"]

# Read all local records
data = {}

with local_engine.connect() as src:
    for table in tables:
        data[table] = [
            dict(row) for row in
            src.execute(text(f"SELECT * FROM `{table}`")).mappings()
        ]

print("Local records loaded.")

# Insert records into TiDB in one transaction
with cloud_engine.begin() as dst:

    # Prevent duplicate email migration
    existing_emails = set(
        dst.execute(text("SELECT email FROM users")).scalars()
    )

    local_emails = {row["email"] for row in data["users"]}
    conflicts = existing_emails.intersection(local_emails)

    if conflicts:
        raise ValueError(f"Duplicate emails found: {conflicts}")

    # Generate separate ID mappings
    id_maps = {}

    for table in tables:
        current_max = dst.execute(
            text(f"SELECT COALESCE(MAX(id), 30000) FROM `{table}`")
        ).scalar()

        start_id = max(current_max, 30000) + 1

        id_maps[table] = {
            row["id"]: start_id + index
            for index, row in enumerate(data[table])
        }

    # 1. Migrate users
    for row in data["users"]:
        dst.execute(text("""
            INSERT INTO users (
                id, name, email, password, role, is_super_admin,
                verification_status, medical_registration_number,
                medical_qualification, clinic_name, certificate_path,
                phone_number, date_of_birth, profile_image, reset_token_id
            ) VALUES (
                :id, :name, :email, :password, :role, :is_super_admin,
                :verification_status, :medical_registration_number,
                :medical_qualification, :clinic_name, :certificate_path,
                :phone_number, :date_of_birth, :profile_image, :reset_token_id
            )
        """), {
            **row,
            "id": id_maps["users"][row["id"]]
        })

    # 2. Migrate predictions
    for row in data["predictions"]:
        dst.execute(text("""
            INSERT INTO predictions (
                id, patient_id, image_path,
                predicted_disease, confidence, created_at
            ) VALUES (
                :id, :patient_id, :image_path,
                :predicted_disease, :confidence, :created_at
            )
        """), {
            **row,
            "id": id_maps["predictions"][row["id"]],
            "patient_id": id_maps["users"][row["patient_id"]]
        })

    # 3. Migrate prediction results
    for row in data["prediction_results"]:
        dst.execute(text("""
            INSERT INTO prediction_results (
                id, prediction_id, disease, confidence, `rank`
            ) VALUES (
                :id, :prediction_id, :disease, :confidence, :rank
            )
        """), {
            **row,
            "id": id_maps["prediction_results"][row["id"]],
            "prediction_id": id_maps["predictions"][row["prediction_id"]]
        })

    # 4. Migrate appointments
    for row in data["appointments"]:
        dst.execute(text("""
            INSERT INTO appointments (
                id, patient_id, dermatologist_id,
                appointment_date, status, created_at,
                cancelled_by, proposed_date, rescheduled_by
            ) VALUES (
                :id, :patient_id, :dermatologist_id,
                :appointment_date, :status, :created_at,
                :cancelled_by, :proposed_date, :rescheduled_by
            )
        """), {
            **row,
            "id": id_maps["appointments"][row["id"]],
            "patient_id": id_maps["users"][row["patient_id"]],
            "dermatologist_id": id_maps["users"][row["dermatologist_id"]]
        })

    print("All records inserted successfully!")

print("Migration committed.")

local_engine.dispose()