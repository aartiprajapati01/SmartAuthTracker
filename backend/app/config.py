from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    MONGODB_URL: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "smartauthtracker"
    SECRET_KEY: str = "smartauth-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    GMAIL_USER: str = ""
    GMAIL_APP_PASSWORD: str = ""
    OTP_DEV_MODE: bool = True

    class Config:
        env_file = ".env"


settings = Settings()
