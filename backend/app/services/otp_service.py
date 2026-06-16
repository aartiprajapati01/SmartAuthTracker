import secrets
import smtplib
from datetime import datetime, timedelta
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings


def generate_otp() -> str:
    return str(secrets.randbelow(1000000)).zfill(6)


async def send_login_email_otp(email: str, otp_code: str) -> None:
    if not settings.GMAIL_USER or not settings.GMAIL_APP_PASSWORD:
        print(f"[DEV OTP] To: {email} | Code: {otp_code}")
        return
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "SmartAuthTracker — Your Login OTP"
    msg["From"] = settings.GMAIL_USER
    msg["To"] = email
    body = (
        f"Your one-time login verification code is:\n\n"
        f"    {otp_code}\n\n"
        f"This code expires in 10 minutes.\n"
        f"Do not share it with anyone.\n\n"
        f"If you did not attempt to log in, please secure your account immediately."
    )
    msg.attach(MIMEText(body, "plain"))
    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(settings.GMAIL_USER, settings.GMAIL_APP_PASSWORD)
        server.sendmail(settings.GMAIL_USER, email, msg.as_string())


async def store_login_otp(db, user_id: str, otp_code: str, login_history_id: str) -> None:
    await db["login_otps"].delete_many({"user_id": user_id})
    await db["login_otps"].insert_one({
        "user_id": user_id,
        "otp_code": otp_code,
        "login_history_id": login_history_id,
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(minutes=10),
    })


async def verify_login_otp_code(db, user_id: str, otp_code: str):
    record = await db["login_otps"].find_one({
        "user_id": user_id,
        "otp_code": otp_code,
        "expires_at": {"$gt": datetime.utcnow()},
    })
    if not record:
        return None
    history_id = record["login_history_id"]
    await db["login_otps"].delete_one({"_id": record["_id"]})
    return history_id
