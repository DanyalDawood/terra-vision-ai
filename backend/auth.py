# ============================================================
# FILE: backend/auth.py
# Provides password hashing (bcrypt) and JWT token helpers.
# Install deps:  pip install passlib[bcrypt] python-jose[cryptography]
# ============================================================

import os
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from passlib.context import CryptContext
from jose import JWTError, jwt

# ── Config ────────────────────────────────────────────────────
# Set SECRET_KEY in your environment (or .env file).
# A strong random default is used only for local dev — CHANGE THIS in production.
SECRET_KEY: str = os.getenv("SECRET_KEY", "change-me-to-a-long-random-string-in-production")
ALGORITHM: str  = "HS256"
TOKEN_EXPIRE_DAYS: int = 30

# ── Password hashing ──────────────────────────────────────────
_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(plain: str) -> str:
    """Return a bcrypt hash of *plain*."""
    return _pwd_context.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    """Return True if *plain* matches *hashed*."""
    return _pwd_context.verify(plain, hashed)

# ── JWT ───────────────────────────────────────────────────────

def create_token(user_id: int, email: str) -> str:
    """Create a signed JWT that expires in TOKEN_EXPIRE_DAYS days."""
    expire = datetime.utcnow() + timedelta(days=TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def _decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail=f"Invalid or expired token: {exc}")


# ── FastAPI dependency ────────────────────────────────────────
_bearer = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
) -> dict:
    """
    FastAPI dependency.
    Usage:  current_user: dict = Depends(auth_lib.get_current_user)
    Returns: {"user_id": int, "email": str}
    """
    data = _decode_token(credentials.credentials)
    try:
        return {
            "user_id": int(data["sub"]),
            "email":   data["email"],
        }
    except (KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Malformed token payload.")