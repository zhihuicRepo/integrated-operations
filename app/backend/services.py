"""共享数据访问：供各 router 与 Agent 工具调用复用。"""
from collections import Counter
from datetime import datetime, timedelta

from .database import get_conn


ALERT_FIELDS = "id, customer_id, title, level, source, asset, status, owner, first_at, last_at, occur_count"


def _alert_dict(row) -> dict:
    return {
        "id": row["id"], "customerId": row["customer_id"], "title": row["title"],
        "level": row["level"], "source": row["source"], "asset": row["asset"],
        "status": row["status"], "owner": row["owner"], "time": row["first_at"],
        "count": row["occur_count"],
    }


def visible_customer_ids(user: dict, requested: str | None = None) -> list[str]:
    allowed = user.get("customer_ids") or []
    if user.get("data_scope") == "ALL":
        allowed = [c[0] for c in list_customers()]
    if requested:
        return [requested] if requested in allowed else []
    return allowed


def list_alerts(user: dict, customer_id: str | None = None, level: str | None = None,
                status: str | None = None, keyword: str | None = None) -> list[dict]:
    ids = visible_customer_ids(user, customer_id)
    if not ids:
        return []
    sql = f"SELECT {ALERT_FIELDS} FROM alm_event WHERE customer_id IN ({','.join('?' * len(ids))})"
    args: list = list(ids)
    if level:
        sql += " AND level = ?"
        args.append(level)
    if status:
        if status == "未恢复":
            sql += " AND status != '已恢复'"
        else:
            sql += " AND status = ?"
            args.append(status)
    if keyword:
        sql += " AND (title LIKE ? OR asset LIKE ?)"
        args += [f"%{keyword}%", f"%{keyword}%"]
    sql += " ORDER BY first_at DESC"
    with get_conn() as conn:
        return [_alert_dict(r) for r in conn.execute(sql, args).fetchall()]


def alert_stats(user: dict) -> dict:
    rows = list_alerts(user)
    by_level = Counter(r["level"] for r in rows if r["status"] != "已恢复")
    by_status = Counter(r["status"] for r in rows)
    return {
        "total": len(rows),
        "open": sum(1 for r in rows if r["status"] != "已恢复"),
        "byLevel": {k: by_level.get(k, 0) for k in ["P1", "P2", "P3", "P4"]},
        "byStatus": dict(by_status),
    }


def get_alert(alert_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(f"SELECT {ALERT_FIELDS} FROM alm_event WHERE id = ? COLLATE NOCASE", (alert_id,)).fetchone()
    return _alert_dict(row) if row else None


def set_alert_status(alert_id: str, status: str, owner: str | None = None) -> dict | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM alm_event WHERE id = ? COLLATE NOCASE", (alert_id,)).fetchone()
        if not row:
            return None
        new_owner = owner or row["owner"] or ""
        conn.execute(
            "UPDATE alm_event SET status = ?, owner = ?, last_at = ? WHERE id = ?",
            (status, new_owner, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), alert_id),
        )
        updated = conn.execute(f"SELECT {ALERT_FIELDS} FROM alm_event WHERE id = ?", (alert_id,)).fetchone()
    return _alert_dict(updated)


def ingest_alert(payload: dict) -> dict:
    fingerprint = payload.get("fingerprint") or f"{payload['customerId']}-{payload['asset']}-{payload['title']}"
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM alm_event WHERE fingerprint = ?", (fingerprint,)).fetchone()
        if existing:
            conn.execute("UPDATE alm_event SET occur_count = occur_count + 1, last_at = ? WHERE fingerprint = ?",
                         (now, fingerprint))
            aid = existing["id"]
        else:
            aid = f"ALM-{payload['customerId']}-{int(datetime.now().timestamp())}"
            conn.execute(
                """INSERT INTO alm_event (id, customer_id, title, level, source, asset, status, owner,
                                          first_at, last_at, occur_count, fingerprint)
                   VALUES (?,?,?,?,?,?,?,?,?,?,1,?)""",
                (aid, payload["customerId"], payload["title"], payload.get("level", "P3"),
                 payload.get("source", "CUSTOM"), payload.get("asset", ""), "未处理", "", now, now, fingerprint),
            )
        updated = conn.execute(f"SELECT {ALERT_FIELDS} FROM alm_event WHERE id = ?", (aid,)).fetchone()
    return _alert_dict(updated)


def list_customers() -> list[tuple]:
    with get_conn() as conn:
        return [tuple(r) for r in conn.execute(
            "SELECT id, code, name, short, region, industry, tier, contact, phone, sla_target, contract_end FROM customer"
        ).fetchall()]


def list_users() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, username, real_name, dept, role_code, customer_ids, status, last_login_at FROM sys_user ORDER BY created_at"
        ).fetchall()
    return [{**dict(r), "customerIds": [c for c in str(r["customer_ids"]).split(",") if c]} for r in rows]


def list_audit_logs(limit: int = 100) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, username, module, action, target, customer_id, result, created_at FROM sys_audit_log ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def list_targets(user: dict, customer_id: str | None = None) -> list[dict]:
    ids = visible_customer_ids(user, customer_id)
    if not ids:
        return []
    with get_conn() as conn:
        rows = conn.execute(
            f"SELECT id, customer_id, app_code, name, signal_type, datasource, endpoint, status FROM obs_target WHERE customer_id IN ({','.join('?' * len(ids))})",
            ids,
        ).fetchall()
    return [{
        "id": r["id"], "customerId": r["customer_id"], "appCode": r["app_code"], "name": r["name"],
        "signalType": r["signal_type"], "datasource": r["datasource"], "endpoint": r["endpoint"], "status": r["status"],
    } for r in rows]


def list_metrics(target_id: str, hours: int = 24) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT ts, cpu, mem, disk, latency, error_rate FROM obs_metric WHERE target_id = ? ORDER BY ts DESC LIMIT ?",
            (target_id, min(hours, 168)),
        ).fetchall()
    return [{
        "time": r["ts"], "cpu": r["cpu"], "mem": r["mem"], "disk": r["disk"],
        "latency": r["latency"], "errorRate": r["error_rate"],
    } for r in reversed(rows)]


def list_logs(target_id: str | None = None, level: str | None = None, keyword: str | None = None) -> list[dict]:
    sql = "SELECT id, target_id, ts, level, trace_id, content FROM obs_log WHERE 1=1"
    args: list = []
    if target_id:
        sql += " AND target_id = ?"; args.append(target_id)
    if level:
        sql += " AND level = ?"; args.append(level)
    if keyword:
        sql += " AND content LIKE ?"; args.append(f"%{keyword}%")
    sql += " ORDER BY ts DESC LIMIT 200"
    with get_conn() as conn:
        rows = conn.execute(sql, args).fetchall()
    return [{
        "id": r["id"], "targetId": r["target_id"], "time": r["ts"], "level": r["level"],
        "traceId": r["trace_id"], "content": r["content"],
    } for r in rows]


def list_events(customer_id: str | None = None) -> list[dict]:
    sql = "SELECT id, customer_id, app_code, event_type, content, event_time FROM obs_event WHERE 1=1"
    args: list = []
    if customer_id:
        sql += " AND customer_id = ?"; args.append(customer_id)
    sql += " ORDER BY event_time DESC LIMIT 100"
    with get_conn() as conn:
        rows = conn.execute(sql, args).fetchall()
    return [{
        "id": r["id"], "customerId": r["customer_id"], "appCode": r["app_code"],
        "eventType": r["event_type"], "content": r["content"], "time": r["event_time"],
    } for r in rows]


def save_conversation(user_id: str, conversation_id: str, title: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO agent_conversation (id, user_id, title, created_at) VALUES (?,?,?,?)",
            (conversation_id, user_id, title, datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
        )


def save_message(conversation_id: str, role: str, content: str, payload: dict | None = None) -> int:
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO agent_message (conversation_id, role, content, payload, created_at) VALUES (?,?,?,?,?)",
            (conversation_id, role, content, __import__("json").dumps(payload or {}, ensure_ascii=False),
             datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
        )
        return cur.lastrowid
