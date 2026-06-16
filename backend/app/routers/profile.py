from fastapi import APIRouter, Depends
from app.core.security import get_current_user
from app.database import get_db

router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.get("/me")
async def get_profile(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user["_id"]),
        "username": current_user["username"],
        "email": current_user["email"],
        "created_at": current_user.get("created_at", "").isoformat() if current_user.get("created_at") else None,
    }


@router.get("/login-history")
async def get_login_history(current_user=Depends(get_current_user)):
    db = get_db()
    user_id = str(current_user["_id"])
    cursor = db["login_history"].find(
        {"user_id": user_id},
    ).sort("timestamp", -1).limit(25)

    history = []
    async for doc in cursor:
        history.append({
            "id": str(doc["_id"]),
            "timestamp": doc["timestamp"].isoformat() if doc.get("timestamp") else None,
            "ip_address": doc.get("ip_address", "Unknown"),
            "browser": doc.get("browser", "unknown"),
            "os": doc.get("os", "Unknown"),
            "device_type": doc.get("device_type", "unknown"),
            "status": doc.get("status", "unknown"),
            "denial_reason": doc.get("denial_reason"),
        })
    return {"history": history, "total": len(history)}
