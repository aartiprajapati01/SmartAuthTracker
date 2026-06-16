from fastapi import APIRouter, HTTPException, Request, Depends
from datetime import datetime
from bson import ObjectId
from app.database import get_db
from app.core.security import (
    hash_password, verify_password,
    create_access_token, create_pending_token, decode_pending_token,
    get_current_user,
)
from app.models.user import RegisterRequest, LoginRequest, VerifyOTPRequest, ResendOTPRequest
from app.services.device_detector import detect_browser, detect_os, detect_device
from app.services.otp_service import (
    generate_otp, send_login_email_otp,
    store_login_otp, verify_login_otp_code,
)
from app.config import settings

router = APIRouter(prefix="/api/auth", tags=["auth"])


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def is_within_mobile_hours() -> bool:
    """Allow mobile login only between 10:00 and 13:00 UTC."""
    now = datetime.utcnow()
    return 10 <= now.hour < 13


@router.post("/register")
async def register(data: RegisterRequest):
    db = get_db()
    if await db["users"].find_one({"email": data.email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    if await db["users"].find_one({"username": data.username}):
        raise HTTPException(status_code=400, detail="Username already taken")

    result = await db["users"].insert_one({
        "username": data.username,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "created_at": datetime.utcnow(),
    })
    return {"message": "Registration successful", "user_id": str(result.inserted_id)}


@router.post("/login")
async def login(data: LoginRequest, request: Request):
    db = get_db()
    user = await db["users"].find_one({"email": data.email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user_agent = request.headers.get("User-Agent", "")
    ip_address = get_client_ip(request)
    browser = detect_browser(user_agent)
    os_name = detect_os(user_agent)
    device_type = detect_device(user_agent)
    user_id = str(user["_id"])

    # Mobile time restriction: 10:00 AM – 1:00 PM UTC
    if device_type == "mobile" and not is_within_mobile_hours():
        await db["login_history"].insert_one({
            "user_id": user_id,
            "timestamp": datetime.utcnow(),
            "ip_address": ip_address,
            "browser": browser,
            "os": os_name,
            "device_type": device_type,
            "user_agent": user_agent,
            "status": "denied",
            "denial_reason": "Mobile login attempted outside allowed hours (10:00 AM – 1:00 PM UTC)",
        })
        raise HTTPException(
            status_code=403,
            detail="Mobile access is only allowed between 10:00 AM and 1:00 PM (UTC). Please try again during allowed hours.",
        )

    # Microsoft browser (Edge / IE): direct access, no OTP
    if browser == "microsoft":
        access_token = create_access_token(user_id)
        await db["login_history"].insert_one({
            "user_id": user_id,
            "timestamp": datetime.utcnow(),
            "ip_address": ip_address,
            "browser": browser,
            "os": os_name,
            "device_type": device_type,
            "user_agent": user_agent,
            "status": "success",
        })
        return {
            "requires_otp": False,
            "access_token": access_token,
            "token_type": "bearer",
            "username": user["username"],
        }

    # Chrome and all other browsers: OTP required
    otp_code = generate_otp()
    pending_token = create_pending_token(user_id)

    history_doc = await db["login_history"].insert_one({
        "user_id": user_id,
        "timestamp": datetime.utcnow(),
        "ip_address": ip_address,
        "browser": browser,
        "os": os_name,
        "device_type": device_type,
        "user_agent": user_agent,
        "status": "otp_pending",
    })

    await store_login_otp(db, user_id, otp_code, str(history_doc.inserted_id))
    await send_login_email_otp(user["email"], otp_code)

    masked_email = user["email"][:3] + "***@" + user["email"].split("@")[-1]
    return {
        "requires_otp": True,
        "pending_token": pending_token,
        "message": f"OTP sent to {masked_email}",
        "dev_otp": otp_code if settings.OTP_DEV_MODE else None,
    }


@router.post("/verify-login-otp")
async def verify_login_otp(data: VerifyOTPRequest):
    db = get_db()
    user_id = decode_pending_token(data.pending_token)

    history_id = await verify_login_otp_code(db, user_id, data.otp_code)
    if not history_id:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP code")

    await db["login_history"].update_one(
        {"_id": ObjectId(history_id)},
        {"$set": {"status": "success"}},
    )

    user = await db["users"].find_one({"_id": ObjectId(user_id)})
    return {
        "access_token": create_access_token(user_id),
        "token_type": "bearer",
        "username": user["username"],
    }


@router.post("/resend-login-otp")
async def resend_login_otp(data: ResendOTPRequest):
    db = get_db()
    user_id = decode_pending_token(data.pending_token)

    user = await db["users"].find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    otp_code = generate_otp()
    existing = await db["login_otps"].find_one({"user_id": user_id})
    history_id = existing["login_history_id"] if existing else ""

    await store_login_otp(db, user_id, otp_code, history_id)
    await send_login_email_otp(user["email"], otp_code)

    return {
        "message": "OTP resent successfully",
        "dev_otp": otp_code if settings.OTP_DEV_MODE else None,
    }


@router.get("/me")
async def get_me(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user["_id"]),
        "username": current_user["username"],
        "email": current_user["email"],
    }
