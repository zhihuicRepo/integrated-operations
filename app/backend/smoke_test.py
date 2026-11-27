"""端到端冒烟测试：登录 / 注册 / Agent / 处置 / 持久化。

运行： .venv/bin/python app/backend/smoke_test.py
"""
import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8080"


def call(path, payload=None, token=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        BASE + path,
        data=data,
        headers={"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {})},
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            return json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode())


def main():
    checks = []
    login = call("/api/auth/login", {"username": "admin", "password": "admin"})
    checks.append(("admin/admin 登录", login.get("code") == 0))
    token = (login.get("data") or {}).get("accessToken")

    reg = call("/api/auth/register", {"username": "smoke_user", "password": "smoke123", "realName": "冒烟测试"})
    checks.append(("注册新账号", reg.get("code") == 0 or reg.get("code") == 40901))

    alerts = call("/api/incident/alerts", token=token)
    checks.append(("告警列表来自数据库", alerts.get("code") == 0 and len(alerts.get("data") or []) > 0))

    chat = call("/api/agent/chat", {"question": "当前有哪些未恢复的严重告警？"}, token)
    checks.append(("Agent 告警问答", chat.get("code") == 0 and (chat.get("data") or {}).get("intent") == "ALERT"))

    metric = call("/api/agent/chat", {"question": "查看核心账务系统最近的 CPU 和内存指标"}, token)
    checks.append(("Agent 指标问答", metric.get("code") == 0 and (metric.get("data") or {}).get("intent") == "METRIC"))

    action = call("/api/agent/chat", {"question": "认领 ALM-c1-2"}, token)
    checks.append(("Agent 执行处置", action.get("code") == 0 and (action.get("data") or {}).get("intent") == "ACTION"))

    detail = call("/api/incident/alerts/ALM-c1-2", token=token)
    checks.append(("处置结果持久化", (detail.get("data") or {}).get("status") == "已认领"))

    history = call("/api/agent/conversations", token=token)
    checks.append(("Agent 会话落库", history.get("code") == 0 and len(history.get("data") or []) > 0))

    for name, passed in checks:
        print(f"{'PASS' if passed else 'FAIL'}  {name}")
    if not all(p for _, p in checks):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
