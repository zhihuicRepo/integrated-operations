# ops-platform · Spring Cloud 开发框架

按 `assets/documents/springcloud-design/00~06` 分册生成的 20 个服务模块 + 7 个公共模块的 Maven 骨架。

## 角色分工（与 06 分册一致）
| 角色 | 负责模块 |
|---|---|
| 架构师 | 父 POM、ops-common、网关路由/鉴权基线、SQL 规范、评审 |
| 后端技术负责人 | ops-auth、ops-system、ops-incident、ops-duty 核心域 |
| 系统组 | ops-auth / ops-system / ops-customer / ops-gateway / ops-api |
| 运维组 | ops-cmdb / ops-maintenance / ops-change / ops-incident |
| 服务组 | ops-itsm / ops-duty / ops-optimize / ops-workflow / ops-notify / ops-file |
| 产研组 | ops-devops / ops-observability / ops-agent / ops-adapter / ops-job |
| 前端 | app/frontend（React 18 + Vite + TS + shadcn-ui） |
| 测试/DevOps | 契约测试、CI/CD、Helm、中间件 |

## 目录
- `ops-common/*` 公共底座：R<T>、异常、客户上下文、租户插件、Feign 透传、MQ 事件
- `ops-api` 服务间 Feign 接口与 DTO
- `ops-*` 20 个服务模块（含扩展的 `ops-agent` 智能体服务，端口 9092）
- `db/migration` V0 建库 / V1 建表（COMMON 已展开）/ V2 初始化数据
- `docs/design` 设计分册原样归档；`docs/openapi` 接口契约
- `deploy/compose`、`deploy/helm` 部署模板

## 构建
```bash
mvn -T 2C clean package -DskipTests   # 需要 JDK17 + Maven，各服务镜像由 spring-boot-maven-plugin 构建
```

## 本地零依赖运行
本机没有 Maven/MySQL/Docker 时，使用 `app/backend`（FastAPI + SQLite）运行同一套 API 契约的前端联调版本：
```bash
python3 -m venv .venv && .venv/bin/pip install -r app/backend/requirements.txt
.venv/bin/uvicorn app.backend.main:app --reload --port 8080
```
默认演示账号：`admin` / `admin`。
