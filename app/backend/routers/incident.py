from fastapi import APIRouter, Depends, HTTPException

from ..database import audit
from ..models import AlertActionRequest, AlertIngestRequest
from ..response import ok
from ..security import current_user
from ..services import alert_stats, get_alert, ingest_alert, list_alerts, set_alert_status

router = APIRouter(prefix="/api/incident", tags=["ops-incident"])


@router.get("/alerts")
def alerts(level: str | None = None, status: str | None = None, keyword: str | None = None,
           customerId: str | None = None, user: dict = Depends(current_user)):
    return ok(list_alerts(user, customer_id=customerId, level=level, status=status, keyword=keyword))


@router.get("/alerts/stats")
def stats(user: dict = Depends(current_user)):
    return ok(alert_stats(user))


@router.get("/alerts/{alert_id}")
def alert_detail(alert_id: str, user: dict = Depends(current_user)):
    row = get_alert(alert_id)
    if not row:
        raise HTTPException(status_code=404, detail="告警不存在")
    return ok(row)


@router.post("/alerts/{alert_id}/claim")
def claim(alert_id: str, payload: AlertActionRequest | None = None, user: dict = Depends(current_user)):
    row = set_alert_status(alert_id, "已认领", (payload.owner if payload else None) or user["real_name"])
    if not row:
        raise HTTPException(status_code=404, detail="告警不存在")
    audit(user["username"], "监控告警", "认领", alert_id, row["customerId"])
    return ok(row)


@router.post("/alerts/{alert_id}/process")
def process(alert_id: str, user: dict = Depends(current_user)):
    row = set_alert_status(alert_id, "处理中", user["real_name"])
    if not row:
        raise HTTPException(status_code=404, detail="告警不存在")
    audit(user["username"], "监控告警", "处理", alert_id, row["customerId"])
    return ok(row)


@router.post("/alerts/{alert_id}/recover")
def recover(alert_id: str, user: dict = Depends(current_user)):
    row = set_alert_status(alert_id, "已恢复", user["real_name"])
    if not row:
        raise HTTPException(status_code=404, detail="告警不存在")
    audit(user["username"], "监控告警", "恢复", alert_id, row["customerId"])
    return ok(row)


@router.post("/alerts/ingest")
def ingest(payload: AlertIngestRequest, user: dict = Depends(current_user)):
    row = ingest_alert(payload.model_dump())
    audit(user["username"], "监控告警", "告警接入", row["id"], row["customerId"])
    return ok(row)
