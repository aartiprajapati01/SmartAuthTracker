from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime


class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str

    @field_validator('email')
    @classmethod
    def email_must_be_valid(cls, v):
        v = v.strip().lower()
        if '@' not in v or '.' not in v.split('@')[-1]:
            raise ValueError('Invalid email address')
        return v

    @field_validator('username')
    @classmethod
    def username_no_spaces(cls, v):
        return v.strip()


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator('email')
    @classmethod
    def email_strip(cls, v):
        return v.strip().lower()


class VerifyOTPRequest(BaseModel):
    pending_token: str
    otp_code: str


class ResendOTPRequest(BaseModel):
    pending_token: str


class UserOut(BaseModel):
    id: str
    username: str
    email: str


class LoginHistoryItem(BaseModel):
    id: str
    timestamp: str
    ip_address: str
    browser: str
    os: str
    device_type: str
    status: str
    denial_reason: Optional[str] = None
