from fastapi import APIRouter, Depends

from ..response import ok
from ..security import current_user
from ..services import list_audit_logs, list_customers, list_users

router = APIRouter(prefix="/api/system", tags=["ops-system"])


@router.get("/users")
def users(user: dict = Depends(current_user)):
    return ok(list_users())


@router.get("/audit-logs")
def audit_logs(limit: int = 100, user: dict = Depends(current_user)):
    return ok(list_audit_logs(min(limit, 500)))


@router.get("/customers")
def customers(user: dict = Depends(current_user)):
    rows = list_customers()
    if user["data_scope"] != "ALL":
        rows = [r for r in rows if r[0] in user["customer_ids"]]
    return ok([{"id": r[0], "code": r[1], "name": r[2], "short": r[3], "region": r[4],
                "industry": r[5], "tier": r[6], "contact": r[7], "phone": r[8],
                "slaTarget": r[9], "contractEnd": r[10]} for r in rows])
