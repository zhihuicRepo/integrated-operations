from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt
from fastapi import Depends, Header, HTTPException

from .config import ACCESS_TOKEN_TTL, JWT_ALGORITHM, JWT_SECRET, REFRESH_TOKEN_TTL
from .database import get_conn


def hash_password(raw: str) -> str:
    return bcrypt.hashpw(raw.encode("utf-8")[:72], bcrypt.gensalt(rounds=10)).decode("utf-8")


def verify_password(raw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(raw.encode("utf-8")[:72], hashed.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def issue_token(user: dict, kind: str = "access") -> str:
    now = datetime.now(timezone.utc)
    ttl = ACCESS_TOKEN_TTL if kind == "access" else REFRESH_TOKEN_TTL
    payload = {
        "sub": user["username"],
        "uid": user["id"],
        "kind": kind,
        "iat": now,
        "exp": now + timedelta(seconds=ttl),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="令牌已过期")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="无效令牌")


def current_user(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="未登录")
    payload = decode_token(authorization.split(" ", 1)[1].strip())
    if payload.get("kind") != "access":
        raise HTTPException(status_code=401, detail="令牌类型错误")
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, username, real_name, role_code, data_scope, customer_ids, status FROM sys_user WHERE id = ?",
            (payload.get("uid"),),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="用户不存在")
    user = dict(row)
    if user["status"] != "ENABLED":
        raise HTTPException(status_code=401, detail="账号已停用")
    user["customer_ids"] = [c for c in str(user["customer_ids"] or "").split(",") if c]
    return user


def require_role(*codes: str):
    def _guard(user: dict = Depends(current_user)) -> dict:
        if codes and user.get("role_code") not in codes:
            raise HTTPException(status_code=403, detail="无权限执行该操作")
        return user
    return _guard
