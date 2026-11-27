# 本地联调后端（FastAPI + SQLite）

在缺少 Maven / MySQL / Docker 的开发机上，用同一份 API 契约跑通登录、Agent 与数据持久化。生产实现见 `ops-platform/` 的 Spring Cloud 模块。

## 启动
```bash
cd <项目根>
./.venv/bin/uvicorn app.backend.main:app --port 8080
# 或 python -m uvicorn app.backend.main:app --port 8080
```

- 数据库文件：`app/backend/data/ops_platform_local.db`（首次启动自动建表并灌入演示数据；采用内存日志避免沙箱临时文件限制）
- 默认账号：`admin` / `admin`；演示账号 `zhangwei`、`lina` 等密码同为 `admin`
- 接口文档：http://localhost:8080/docs

## 契约对照
| 前端调用 | 本地后端 | Spring Cloud 服务 |
|---|---|---|
| `/api/auth/login` `/register` `/me` | auth.py | ops-auth |
| `/api/system/users` `/customers` `/audit-logs` | system.py | ops-system |
| `/api/incident/alerts*` | incident.py | ops-incident |
| `/api/obs/targets` `/metrics` `/logs` `/events` | observability.py | ops-observability |
| `/api/agent/chat` `/actions/execute` | agent.py | ops-agent（新增） |

统一返回体 `{code, msg, data, traceId}`，认证 `Authorization: Bearer <JWT>`，数据范围按 `customer_ids` 过滤。
