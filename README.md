# 运维一体化平台 · Demo 实现进展与后续计划

依据 `assets/documents/运维一体化平台_SpringCloud开发框架设计.md` 及 `assets/documents/springcloud-design/00~06` 分册实现。

本文件按「**怎么跑 → 怎么实现 → 做到哪一步 → 下一步优先做什么**」组织：先看当前可运行 Demo，再交代实现取舍与完成度，最后给出按优先级排序的演进计划。

<img width="1906" height="967" alt="image" src="https://github.com/user-attachments/assets/3d900aa1-50ad-4bd1-9ed9-680b9e7a276f" />

---

## 一、当前 Demo：启动方式与开发进展

### 1.1 一键启动 / 停止

```bash
cd <项目根>

# 一键启动后端(8080) + 前端(5173)
# 幂等：已健康运行则跳过；PID 与日志写入 tmp/demo-runtime/
./start.sh

# 一键停止：按 PID 文件 + 端口监听定位，校验进程工作目录，仅停止本项目进程
./stop.sh
```

启动后访问：

| 入口 | 地址 | 说明 |
|---|---|---|
| 前端页面 | http://localhost:5173 | 登录页、工作台、监控告警、运维 Agent |
| 后端接口文档 | http://localhost:8080/docs | FastAPI 自动生成的 OpenAPI 交互页 |
| 健康检查 | http://localhost:8080/api/health | 返回 200 表示后端就绪 |
| 演示账号 | `admin` / `admin` | 登录页可一键填充，也可注册新账号 |

手动启动方式（排障时使用）：

```bash
cd <项目根>
TMPDIR="$PWD/tmp/sandbox" ./.venv/bin/uvicorn app.backend.main:app --port 8080

cd app/frontend
BACKEND_PORT=8080 npm run dev
```

> `tmp/` 集中存放运行期与沙箱临时文件：`tmp/demo-runtime/` 为 PID 与日志，`tmp/sandbox/` 为进程临时文件，`tmp/vite-cache/` 为 Vite 预构建缓存（旧缓存轮换至 `tmp/vite-cache-archive/`，避免触发沙箱批量删除保护）。
>
> 当前沙箱禁止删除临时文件，`npm run build` 会卡在 esbuild 临时文件清理；开发服务器和 `npx tsc --noEmit` 可正常工作。常规环境可直接 `npm run build`。
>
> 页面顶部「切换登录身份」是原型演示功能，真实身份以 JWT 登录用户为准。

### 1.2 本轮开发进展

本轮不是只做静态原型，而是完成了「**设计文档 → 代码框架 → 可运行内核 → 前端接入 → 联调验证**」的完整闭环：

1. **框架落地**：按设计分册生成 `ops-platform/` Spring Cloud 多模块骨架，并把数据库、初始化数据、Nacos、部署与 OpenAPI 契约一并产出。
2. **可运行内核**：由于本机没有 Maven / MySQL / Docker，额外实现 `app/backend/` FastAPI + SQLite 后端，遵循同一套 REST 契约，让 Demo 能真正启动、登录、查数据、做处置。
3. **前端接入**：在既有 React 原型上接入真实 API，新增登录注册、路由守卫和运维 Agent 控制台，告警页改为读取数据库。
4. **工程收尾**：补齐一键启停、日志/PID 归拢、临时目录治理、Vite 缓存与 Node 路径兼容，解决在受限环境下无法启动的问题。

验证结果：`npx tsc --noEmit` 通过；后端 `smoke_test.py` 8 项全部通过；`./start.sh` 与 `./stop.sh` 冷启动闭环验证通过，前后端健康检查均返回 200。

---

## 二、实现思路与关键取舍

| 取舍点 | 本次选择 | 原因 | 代价 / 后续动作 |
|---|---|---|---|
| 目标架构 vs 可运行环境 | **双轨**：Spring Cloud 骨架 + FastAPI 可运行内核 | 设计文档要求 Java 微服务，但本机缺 Maven/MySQL/Docker；骨架保证方向正确，内核保证 Demo 可演示 | 两套代码需保持契约一致；生产切换时以 Java 服务替换 FastAPI |
| 契约优先 | 先落 4 份 OpenAPI（auth / incident / observability / agent），前后端按契约对接 | 避免前后端各自发明字段；未来切网关时前端改动最小 | 契约变更需同步维护 YAML 与后端实现 |
| 数据存储 | 本地 SQLite；生产 SQL 保留 Flyway `V0~V2`（MySQL DDL） | 零中间件依赖即可演示持久化；生产脚本不丢 | SQLite 仅适配 Demo，事务/并发/租户隔离需回到 MySQL |
| Agent 实现 | 规则 + 意图识别 + 工具调用，不依赖大模型 | 离线可跑、结果可解释、演示稳定 | 无法做开放问答与深度根因推理；后续接 LLM + RAG |
| 前端改造范围 | 复用既有前端页面与 DESIGN.md 视觉体系，只改登录、告警、Agent 三处数据链路 | 保证界面一致性，降低回归风险 | 值班、变更、服务请求等页面仍为原型静态数据 |
| 权限与租户 | 演示角色切换 + JWT 身份认证 | 快速跑通登录态与页面守卫 | 细粒度 RBAC、客户数据隔离未做，生产前必须补 |
| 环境适配 | 启动脚本显式解析 Node / esbuild，临时文件与缓存统一进 `tmp/` | 解决沙箱下 `env: node: No such file` 与批量删除拦截 | 属于工程兜底，不代表生产部署方式 |

一句话概括取舍：**先用最小可运行内核证明业务闭环和交互契约，同时把生产架构的骨架与契约保留下来，后续按优先级逐块替换，而不是一次性把全栈微服务做完。**

---

## 三、当前完成程度

### 3.1 已完成

| 模块 | 状态 | 具体内容 |
|---|---|---|
| Spring Cloud 框架 | [完成] | 父 POM + 7 个 common 模块 + `ops-api` + 20 个服务模块（含扩展 `ops-agent`），共 30 个 POM；Nacos bootstrap、docker-compose、Helm、`AGENTS.md`、设计分册归档 |
| 数据库脚本 | [完成] | Flyway `V0` 建库、`V1` 建表（COMMON 宏已展开）、`V2` 初始化；admin 密码按 `admin` 生成 BCrypt |
| 契约文档 | [完成] | `docs/openapi/` 下 auth / incident / observability / agent 四份 OpenAPI |
| 可运行后端 | [完成] | FastAPI + SQLite，11 张表；JWT + BCrypt；登录/注册/刷新/登出/用户查询；告警查询、认领、处理、恢复、告警录入；指标/日志/事件/链路/目标查询；用户、客户、审计日志查询 |
| Agent 服务 | [完成] | `POST /api/agent/chat` 意图识别 + 工具调用，支持告警查询、指标/日志/事件、态势汇总、认领/恢复处置；会话与消息落库；支持推荐问题与历史会话 |
| 数据持久化 | [完成] | `app/backend/data/ops_platform_local.db`；告警处置、Agent 会话、审计日志均写库 |
| 前端接入 | [完成] | 登录/注册页、路由守卫、退出登录、告警中心读库、Agent 控制台（对话框 + 指标折线图）、视觉沿用 `DESIGN.md` |
| 工程化 | [完成] | `start.sh` / `stop.sh` 一键启停；PID 与日志归拢；Node/esbuild 路径兼容；Vite 缓存轮换；临时文件统一进 `tmp/` |
| 验证 | [完成] | `tsc --noEmit` 通过；`smoke_test.py` 8/8 PASS；启停闭环与健康检查通过 |

### 3.2 未完成 / 仅部分完成

| 范围 | 现状 | 说明 |
|---|---|---|
| Java Spring Cloud 服务 | [未开始] | 30 个 POM 仅为骨架，未执行 `mvn package`，服务未编译运行 |
| MySQL / Nacos / Redis / RocketMQ / MinIO | [未开始] | compose 文件已提供，中间件未启动 |
| 真实监控源接入 | [未开始] | Zabbix / Prometheus / Grafana 未对接；指标、日志、告警数据为本地演示数据 |
| 工单闭环 | [部分] | 已实现告警认领/处理/恢复，但没有告警转工单、派单、SLA、工单状态机 |
| 前端页面数据 | [部分] | 登录、告警、Agent 已接真实 API；值班、变更、服务请求、DevOps、产研工作台等仍为原型静态数据 |
| 智能化深度 | [部分] | Agent 为规则式工具调用；无大模型、RAG 知识库、根因推理与自动处置编排 |
| 权限与多租户 | [部分] | 有 JWT 与演示角色切换；无细粒度 RBAC、客户数据隔离 |
| 测试 / CI/CD | [未开始] | 仅有一个后端 smoke test；无契约测试、单元测试覆盖、流水线 |
| 生产安全 | [未开始] | JWT 密钥为开发默认值；无 HTTPS、密钥管理、审计完善 |

---

## 四、后续扩展计划与优先级

### 4.1 优先级判断逻辑

先把平台做成「**看得见、接得住、闭得了环**」，再谈智能化：

- 没有真实监控源，告警和指标就是空中楼阁；
- 没有工单状态机与 SLA，告警处置无法形成可追溯闭环；
- 没有Java Spring Cloud 生产栈，Demo 无法交付到运维环境；
- 智能化必须建立在前三者产出的真实数据和工作流之上，否则只是聊天玩具。

因此按 **P0 生产底座与基础闭环 → P1 可视化整合 → P2 可观测深化 → P3 智能化 → P4 平台治理** 推进。

### 4.2 分阶段计划

| 优先级 | 方向 | 关键任务 | 为什么先做 |
|---|---|---|---|
| **P0** | 切回 Java Spring Cloud 生产栈 | JDK17 + Maven 编译 30 个模块；启动 compose 中间件；执行 `V0~V2`；Nacos 加载各服务配置；前端 `API_BASE` 切到 `ops-gateway`；Feign/MQ 跨服务调用打通 | 设计文档的正式目标，决定能否交付；骨架已就绪，替换成本最低 |
| **P0** | 监控告警基础闭环 | 告警标准化接入、去重收敛、分级分类；认领/处理/恢复状态机；通知渠道（企微/邮件/RocketMQ）；告警持久化与审计补全 | 这是运维平台最核心的“接得住、闭得了环” |
| **P0** | 工单闭环 | 告警转工单、派单/接单、SLA 计时与升级、工单状态流转、处理记录与评价；落地 `ops-itsm` / `ops-workflow` | 告警只是信号，工单才是责任载体；闭环是可考核的前提 |
| **P1** | Zabbix / Prometheus / Grafana 整合 | `ops-adapter` 接 Zabbix webhook 与 Prometheus Alertmanager；统一指标查询适配层；Grafana 面板嵌入/跳转；数据源与告警规则统一管理 | 用户现有工具链必须被兼容，而非推倒重来 |
| **P1** | 前端剩余页面接真实 API | 值班、变更、服务请求、DevOps、产研工作台按契约接入后端；移除原型静态数据 | 让平台从“几个可演示页面”变成完整工作台 |
| **P2** | 可观测中心深化 | metric / trace / log / event 统一模型（OTel）；告警与指标、链路、日志关联定位；拓扑与故障影响面分析 | 有数据基础后才有根因分析价值 |
| **P3** | 智能化演进 | `ops-agent` 从规则式升级为 LLM Function Calling + 运维知识库 RAG；根因分析、变更风险评估、容量预测；高风险动作走人工审批的自动处置编排 | 必须建立在真实数据和闭环流程之上，且要可审计、可回滚 |
| **P4** | 平台治理与交付 | 细粒度 RBAC、客户数据隔离、契约测试与单测覆盖、CI/CD、Helm/K8s 部署、密钥与 HTTPS | 上线前的必要治理，但不阻塞核心业务验证 |

### 4.3 从本地 Demo 切到生产栈的操作顺序

1. 使用 JDK17 + Maven 构建 `ops-platform`（`mvn -T 2C clean package -DskipTests`）。
2. 按 `ops-platform/deploy/compose/docker-compose.yml` 启动 MySQL / Nacos / Redis / RocketMQ / MinIO。
3. 执行 `db/migration/V0~V2` 初始化脚本（admin 密码 BCrypt 已按 `admin` 生成）。
4. 将 `app/frontend/src/lib/http.ts` 的 `API_BASE` 指向网关 `ops-gateway:8080`。
5. 各服务从 Nacos 加载 `bootstrap.yaml` 对应 DataId；跨服务调用走 Feign / MQ。
6. 先迁移 P0 的告警与工单链路，再接 P1 的第三方监控与剩余页面，最后启用 P3 智能能力。

---

## 五、交付物索引

| 目录 | 内容 |
|---|---|
| `ops-platform/` | Spring Cloud 整体代码框架：父 POM + 7 个 common 模块 + `ops-api` + 20 个服务模块（含扩展 `ops-agent`）、Flyway SQL、Nacos bootstrap、docker-compose、Helm、`AGENTS.md`、4 份 OpenAPI、设计分册归档 |
| `app/backend/` | 可运行后端：FastAPI + SQLite，实现 auth / system / incident / observability / agent 的同一套 REST 契约；数据文件 `app/backend/data/ops_platform_local.db` |
| `app/frontend/` | React 18 + Vite + TS + shadcn-ui 原型；新增登录/注册与「运维 Agent」控制台，视觉遵循 `app/frontend/DESIGN.md` |
| `assets/documents/` | 原始设计文档与 `springcloud-design/00~06` 分册 |
| `start.sh` / `stop.sh` | 一键启停；运行期数据位于 `tmp/` |
| `tmp/` | 进程 PID/日志、沙箱临时文件、Vite 缓存与归档 |

---

## 六、角色分工（按 06 分册建议人员结构）

| 角色 | 负责范围 | 本次对应产物 |
|---|---|---|
| 架构师 | 父 POM、版本基线、公共组件、客户隔离、契约评审 | `ops-platform/pom.xml`、`ops-common/*`、`db/migration`、`docs/design` |
| 后端技术负责人 | auth / system / incident / duty 核心域 | `ops-auth`、`ops-system`、`ops-incident`、`ops-duty`、`app/backend/routers/*` |
| 系统组 | 账号、角色、菜单、客户、网关 | `ops-gateway`、`ops-customer`、`ops-api` |
| 运维组 | 资产、巡检、变更、故障 | `ops-cmdb`、`ops-maintenance`、`ops-change`、`ops-incident` |
| 服务组 | 服务请求、值班、优化、流程、通知 | `ops-itsm`、`ops-duty`、`ops-optimize`、`ops-workflow`、`ops-notify`、`ops-file` |
| 产研组 | 制品、可观测、Agent、适配器、调度 | `ops-devops`、`ops-observability`、`ops-agent`、`ops-adapter`、`ops-job` |
| 前端 | 页面、交互、API 接入 | `app/frontend/src/pages/Login.tsx`、`pages/ops/Agent.tsx`、`store/auth.tsx`、`lib/http.ts` |
| 测试 / DevOps | 契约测试、CI、Helm、中间件 | `ops-platform/deploy/*`、`docs/openapi/*` |

---

## 七、功能验证清单（当前 Demo）

- [x] 登录：`POST /api/auth/login`，admin/admin，返回 JWT；未登录自动跳转登录页
- [x] 注册：`POST /api/auth/register`，密码 BCrypt 存储，重复账号返回 409
- [x] Agent 交互：`POST /api/agent/chat` 支持告警查询、指标/日志/事件、态势汇总、处置动作，会话与消息落库
- [x] 数据持久化：SQLite 11 张表，告警认领/恢复、Agent 会话、审计日志均写入数据库
- [x] 界面一致：深炭侧栏 + 白底工作区 + 黄色强调色；Agent 页复用 `PageHeader` / `Panel` / `StatusBadge`
- [x] 告警中心：前端「监控告警」页直接读取数据库告警，可在 Agent 内一键认领
- [x] 一键启停：`start.sh` / `stop.sh` 冷启动闭环通过，日志与 PID 记录归拢在 `tmp/demo-runtime/`
