from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

client: AsyncIOMotorClient = None
db = None


async def connect_db():
    global client, db
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    await db["users"].create_index("username", unique=True)
    await db["users"].create_index("email", unique=True)
    await db["login_otps"].create_index("expires_at", expireAfterSeconds=0)
    await db["login_otps"].create_index("user_id")
    await db["login_history"].create_index("user_id")
    await db["login_history"].create_index("timestamp")


async def close_db():
    global client
    if client:
        client.close()


def get_db():
    return db
