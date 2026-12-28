import os
from dotenv import load_dotenv
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
load_dotenv()
mail_config=ConnectionConfig(
    MAIL_USERNAME=os.getenv("SMTP_EMAIL"),
    MAIL_PASSWORD=os.getenv("SMTP_APP_PASSWORD"),
    MAIL_FROM=os.getenv("SMTP_EMAIL"),
    MAIL_PORT=int(os.getenv("SMTP_PORT","587")),
    MAIL_SERVER=os.getenv("SMTP_SERVER","smtp.gmail.com"),
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True
)
async def send_password_reset_email(email:str,reset_link:str):
    message=MessageSchema(
        subject="CuraSkin - Password Reset",
        recipients=[email],
        body=f"""
        <html>
            <body>
                <h2>Password Reset Request</h2>
                <p>We received a request to reset your CuraSkin password.</p>
                <p>Click the link below to reset your password:</p>
                <a href="{reset_link}">Reset Password</a>
                <p>This link will expire shortly.</p>
                <p>If you did not request this, you can ignore this email.</p>
                <p>Regards,<br>CuraSkin Team</p>
            </body>
        </html>
        """,
        subtype=MessageType.html
    )
    fast_mail=FastMail(mail_config)
    await fast_mail.send_message(message)