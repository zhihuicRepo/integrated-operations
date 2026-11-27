from fastapi import APIRouter, Depends

from ..response import ok
from ..security import current_user
from ..services import list_events, list_logs, list_metrics, list_targets

router = APIRouter(prefix="/api/obs", tags=["ops-observability"])


@router.get("/targets")
def targets(type: str | None = None, customerId: str | None = None, user: dict = Depends(current_user)):
    rows = list_targets(user, customerId)
    if type:
        rows = [r for r in rows if r["signalType"] == type]
    return ok(rows)


@router.get("/metrics")
def metrics(targetId: str | None = None, range: str = "24h", user: dict = Depends(current_user)):
    tid = targetId or (list_targets(user)[0]["id"] if list_targets(user) else "")
    hours = {"1h": 1, "6h": 6, "24h": 24}.get(range, 24)
    points = list_metrics(tid, hours) if tid else []
    return ok({"targetId": tid, "range": range, "points": points})


@router.get("/logs")
def logs(targetId: str | None = None, level: str | None = None, keyword: str | None = None,
         traceId: str | None = None, user: dict = Depends(current_user)):
    rows = list_logs(targetId, level, keyword)
    if traceId:
        rows = [r for r in rows if r["traceId"] == traceId]
    return ok(rows)


@router.get("/events")
def events(customerId: str | None = None, user: dict = Depends(current_user)):
    return ok(list_events(customerId))


@router.get("/traces")
def traces(targetId: str | None = None, user: dict = Depends(current_user)):
    rows = [r for r in list_logs(targetId) if r["traceId"]]
    return ok([{"traceId": r["traceId"], "service": r["targetId"], "startTime": r["time"],
                "spans": 4, "status": "ERROR" if r["level"] == "ERROR" else "OK"} for r in rows])
