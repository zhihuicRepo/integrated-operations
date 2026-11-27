from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from ..database import audit, get_conn
from ..models import LoginRequest, RefreshRequest, RegisterRequest
from ..response import ok
from ..security import current_user, decode_token, hash_password, issue_token, verify_password
from ..services import list_customers, list_users

router = APIRouter(prefix="/api/auth", tags=["ops-auth"])


def _public_user(row: dict) -> dict:
    return {
        "id": row["id"], "username": row["username"], "name": row["real_name"],
        "realName": row["real_name"], "roleCode": row["role_code"],
        "dataScope": row["data_scope"], "dept": row.get("dept", ""),
        "customerIds": [c for c in str(row.get("customer_ids") or "").split(",") if c],
    }


@router.post("/login")
def login(req: LoginRequest):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sys_user WHERE username = ?", (req.username,)).fetchone()
    if not row or not verify_password(req.password, row["password"]):
        audit(req.username, "认证", "登录", result="FAIL")
        raise HTTPException(status_code=401, detail="账号或密码错误")
    if row["status"] != "ENABLED":
        raise HTTPException(status_code=403, detail="账号已停用")
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_conn() as conn:
        conn.execute("UPDATE sys_user SET last_login_at = ? WHERE id = ?", (now, row["id"]))
    user = _public_user(dict(row))
    audit(req.username, "认证", "登录", "账号密码登录")
    return ok({
        "accessToken": issue_token(dict(row)),
        "refreshToken": issue_token(dict(row), "refresh"),
        "tokenType": "Bearer",
        "user": user,
        "roles": [user["roleCode"]],
        "customerId": req.customerId or (user["customerIds"][0] if user["customerIds"] else "c1"),
    })


@router.post("/register")
def register(req: RegisterRequest):
    username = req.username.strip()
    with get_conn() as conn:
        if conn.execute("SELECT 1 FROM sys_user WHERE username = ?", (username,)).fetchone():
            raise HTTPException(status_code=409, detail="账号已存在")
        uid = f"U-{username}"
        allowed = req.customerIds or ["c1", "c2", "c3"]
        conn.execute(
            """INSERT INTO sys_user (id, username, password, real_name, dept, phone, email,
                                     role_code, data_scope, customer_ids, status, created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            (uid, username, hash_password(req.password), req.realName or username, "一线运维组",
             req.phone or "", req.email or "", req.roleCode or "L1_ENGINEER",
             "ALL" if req.roleCode == "ADMIN" else "CUSTOMER", ",".join(allowed), "ENABLED",
             datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
        )
        row = conn.execute("SELECT * FROM sys_user WHERE id = ?", (uid,)).fetchone()
    user = _public_user(dict(row))
    audit(username, "认证", "注册", "新用户注册")
    return ok({"accessToken": issue_token(dict(row)), "refreshToken": issue_token(dict(row), "refresh"), "user": user})


@router.post("/refresh")
def refresh(payload: RefreshRequest):
    try:
        claims = decode_token(payload.refreshToken)
    except HTTPException:
        raise HTTPException(status_code=401, detail="刷新令牌无效或过期")
    if claims.get("kind") != "refresh":
        raise HTTPException(status_code=401, detail="令牌类型错误")
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sys_user WHERE id = ?", (claims.get("uid"),)).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="用户不存在")
    return ok({"accessToken": issue_token(dict(row)), "tokenType": "Bearer"})


@router.post("/logout")
def logout(user: dict = Depends(current_user)):
    audit(user["username"], "认证", "登出")
    return ok(True)


@router.get("/me")
def me(user: dict = Depends(current_user)):
    return ok({
        "user": {
            "id": user["id"], "username": user["username"], "name": user["real_name"],
            "realName": user["real_name"], "roleCode": user["role_code"],
            "dataScope": user["data_scope"], "customerIds": user["customer_ids"],
        },
        "roles": [user["role_code"]],
        "customers": [
            {"id": r[0], "name": r[2], "short": r[3], "region": r[4]}
            for r in list_customers() if user["data_scope"] == "ALL" or r[0] in user["customer_ids"]
        ],
        "permissions": ["*"] if user["role_code"] == "ADMIN" else ["alert:list", "incident:list", "obs:view"],
    })


@router.get("/users")
def users(user: dict = Depends(current_user)):
    return ok(list_users())
