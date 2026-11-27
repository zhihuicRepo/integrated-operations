"""运维 Agent：意图识别 → 工具调用（告警 / 可观测）→ 结构化回答，全链路持久化。"""
import re
import uuid

from fastapi import APIRouter, Depends, HTTPException

from ..database import audit, get_conn
from ..models import AgentActionRequest, AgentChatRequest
from ..response import ok
from ..security import current_user
from ..services import (
    alert_stats, get_alert, list_alerts, list_events, list_logs,
    list_metrics, list_targets, save_conversation, save_message, set_alert_status,
)

router = APIRouter(prefix="/api/agent", tags=["ops-agent"])

SUGGESTIONS = [
    "当前有哪些未恢复的严重告警？",
    "查看核心账务系统最近的 CPU 和内存指标",
    "检索最近的错误日志",
    "汇总当前运维态势并给出处置建议",
    "最近有哪些发布和配置变更事件？",
]


def classify(question: str) -> str:
    q = question.lower()
    if re.search(r"(认领|恢复|处置|处理).{0,20}alm-|alm-.{0,20}(认领|恢复|处置)", q):
        return "ACTION"
    if "告警" in question or "alert" in q:
        return "ALERT"
    if any(k in q for k in ["指标", "cpu", "内存", "磁盘", "延迟", "错误率", "metric"]):
        return "METRIC"
    if "日志" in question or "log" in q:
        return "LOG"
    if any(k in question for k in ["事件", "发布", "变更", "扩容"]):
        return "EVENT"
    if any(k in question for k in ["概况", "总结", "健康", "态势", "汇总", "报告"]):
        return "SUMMARY"
    return "GENERAL"


def _pick_target(user: dict, question: str) -> dict | None:
    targets = list_targets(user)
    if not targets:
        return None
    for t in targets:
        if t["appCode"].lower() in question.lower() or t["name"] in question:
            return t
    if "支付" in question:
        return next((t for t in targets if "payment" in t["appCode"]), targets[0])
    if "运单" in question:
        return next((t for t in targets if "waybill" in t["appCode"]), targets[0])
    return next((t for t in targets if t["signalType"] == "METRIC"), targets[0])


def reason(question: str, user: dict, customer_id: str | None):
    """返回 (intent, answer, data, actions, suggestions)。"""
    intent = classify(question)
    stats = alert_stats(user)

    if intent == "ACTION":
        m = re.search(r"ALM-[A-Za-z0-9-]+", question, re.I)
        if not m:
            return intent, "请指定告警编号，例如「认领 ALM-c1-1」。", {}, [], ["列出未处理告警"]
        alert_id = m.group(0)
        target_status = "已恢复" if "恢复" in question else ("已认领" if "认领" in question else "处理中")
        updated = set_alert_status(alert_id, target_status, user["real_name"])
        if not updated:
            return intent, f"未找到告警 {alert_id}，请核对编号。", {}, [], ["列出未处理告警"]
        audit(user["username"], "智能助手", "Agent处置", alert_id, updated["customerId"])
        return intent, f"已执行：告警 {alert_id} 状态更新为「{target_status}」，处理人 {user['real_name']}。", {"alert": updated}, [], ["查看当前告警列表"]

    if intent == "ALERT":
        only_open = "未恢复" in question or "当前" in question or "严重" in question
        rows = list_alerts(user, customer_id=customer_id, status="未恢复" if only_open else None)
        if "严重" in question:
            rows = [r for r in rows if r["level"] in ("P1", "P2")]
        lines = "\n".join(
            f"- {r['id']} [{r['level']}] {r['title']}｜{r['status']}｜负责人 {r['owner'] or '待认领'}"
            for r in rows[:6]
        ) or "当前筛选下没有告警。"
        answer = (
            f"当前可见告警共 {stats['total']} 条，未恢复 {stats['open']} 条"
            f"（P1 {stats['byLevel']['P1']} / P2 {stats['byLevel']['P2']} / P3 {stats['byLevel']['P3']} / P4 {stats['byLevel']['P4']}）。\n"
            f"本次命中 {len(rows)} 条：\n{lines}"
        )
        actions = [{"label": f"认领 {r['id']}", "action": "claim", "alertId": r["id"]}
                   for r in rows[:6] if r["status"] == "未处理"]
        return intent, answer, {"alerts": rows, "stats": stats}, actions, ["查看 P1 告警的处置建议", "检索相关错误日志"]

    if intent == "METRIC":
        target = _pick_target(user, question)
        if not target:
            return intent, "当前账号没有可观测数据源。", {}, [], []
        points = list_metrics(target["id"], 24)
        if not points:
            return intent, f"数据源「{target['name']}」暂无指标数据。", {"target": target}, [], []
        last = points[-1]
        avg_cpu = round(sum(p["cpu"] for p in points) / len(points), 1)
        peak_mem = max(p["mem"] for p in points)
        answer = (
            f"观测对象：{target['name']}（{target['datasource']}）。\n"
            f"最新 CPU {last['cpu']}% / 内存 {last['mem']}% / 磁盘 {last['disk']}% / 响应 {last['latency']}ms / 错误率 {last['errorRate']}%。\n"
            f"近 24 点 CPU 均值 {avg_cpu}%，内存峰值 {peak_mem}%。"
            + ("建议关注 CPU 持续偏高，结合链路与日志进一步定位。" if avg_cpu > 50 else "指标整体平稳。")
        )
        return intent, answer, {"target": target, "points": points}, [], ["检索该对象的错误日志", "查看最近发布事件"]

    if intent == "LOG":
        level = "ERROR" if ("错误" in question or "error" in question.lower()) else None
        rows = list_logs(level=level)
        lines = "\n".join(f"- [{r['level']}] {r['time']} {r['content']}（traceId={r['traceId']}）" for r in rows[:5]) or "未匹配到日志。"
        answer = f"检索到 {len(rows)} 条日志，展示前 {min(5, len(rows))} 条：\n{lines}"
        return intent, answer, {"logs": rows}, [], ["按 traceId 查看链路", "查看告警列表"]

    if intent == "EVENT":
        rows = list_events()
        lines = "\n".join(f"- {r['time']} [{r['eventType']}] {r['appCode']}：{r['content']}" for r in rows[:6]) or "暂无变更事件。"
        answer = f"近期共 {len(rows)} 条变更事件：\n{lines}"
        return intent, answer, {"events": rows}, [], ["查看发布后指标变化"]

    if intent == "SUMMARY":
        targets = list_targets(user)
        metrics = list_metrics(targets[0]["id"], 24) if targets else []
        latest = metrics[-1] if metrics else None
        answer = (
            f"运维态势速览：告警 {stats['total']} 条，未恢复 {stats['open']} 条"
            f"（P1 {stats['byLevel']['P1']}、P2 {stats['byLevel']['P2']}）；"
            f"可观测数据源 {len(targets)} 个。"
            + (f" 当前 CPU {latest['cpu']}%、内存 {latest['mem']}%。" if latest else "")
            + "\n建议：优先处置 P1 告警，结合指标与日志确认影响范围，必要时升级故障单并启动应急预案。"
        )
        return intent, answer, {"stats": stats, "targets": targets, "metrics": metrics[-12:]}, [], ["列出未恢复告警", "查看错误日志"]

    return intent, (
        "我是运维 Agent，可以帮你：\n"
        "1. 查询监控告警（级别、状态、趋势）\n"
        "2. 查询可观测中心的指标、链路、日志、事件\n"
        "3. 执行告警认领/恢复等处置动作（需二次确认）\n"
        "试试下面的推荐问题。"
    ), {}, [], SUGGESTIONS[:3]


@router.post("/chat")
def chat(req: AgentChatRequest, user: dict = Depends(current_user)):
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="问题不能为空")
    conversation_id = req.conversationId or f"CONV-{uuid.uuid4().hex[:10]}"
    intent, answer, data, actions, suggestions = reason(question, user, req.customerId)
    save_conversation(user["id"], conversation_id, question[:40])
    save_message(conversation_id, "user", question)
    message_id = save_message(conversation_id, "assistant", answer,
                              {"intent": intent, "data": data, "actions": actions, "suggestions": suggestions})
    audit(user["username"], "智能助手", "对话", question[:100])
    return ok({
        "conversationId": conversation_id, "messageId": message_id, "intent": intent,
        "answer": answer, "data": data, "actions": actions, "suggestions": suggestions,
    })


@router.get("/suggestions")
def suggestions(user: dict = Depends(current_user)):
    return ok(SUGGESTIONS)


@router.get("/conversations")
def conversations(user: dict = Depends(current_user)):
    with get_conn() as conn:
        rows = conn.execute(
            """SELECT c.id, c.title, c.created_at,
                      (SELECT COUNT(*) FROM agent_message m WHERE m.conversation_id = c.id) AS msg_count
               FROM agent_conversation c WHERE c.user_id = ? ORDER BY c.created_at DESC LIMIT 50""",
            (user["id"],),
        ).fetchall()
    return ok([{"id": r["id"], "title": r["title"], "createdAt": r["created_at"], "messageCount": r["msg_count"]} for r in rows])


@router.get("/conversations/{conversation_id}/messages")
def messages(conversation_id: str, user: dict = Depends(current_user)):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, role, content, payload, created_at FROM agent_message WHERE conversation_id = ? ORDER BY id",
            (conversation_id,),
        ).fetchall()
    import json
    return ok([{
        "id": r["id"], "role": r["role"], "content": r["content"], "time": r["created_at"],
        "payload": json.loads(r["payload"] or "{}"),
    } for r in rows])


@router.post("/actions/execute")
def execute(payload: AgentActionRequest, user: dict = Depends(current_user)):
    action_map = {"claim": "已认领", "process": "处理中", "recover": "已恢复"}
    if payload.action not in action_map:
        raise HTTPException(status_code=400, detail="不支持的处置动作")
    row = set_alert_status(payload.alertId, action_map[payload.action], user["real_name"])
    if not row:
        raise HTTPException(status_code=404, detail="告警不存在")
    audit(user["username"], "智能助手", f"Agent处置-{payload.action}", payload.alertId, row["customerId"])
    return ok({"alert": row, "message": f"告警 {payload.alertId} 已更新为「{action_map[payload.action]}」"})
