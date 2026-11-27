# 运维一体化平台 · Spring Cloud 整体开发框架设计

## 1. 设计目标
- **以客户为载体**：所有业务数据带 `customer_id`，网关注入客户上下文，数据库层自动隔离，工具平台按客户整合。
- **板块化领域拆分**：工作台、日常维护、变更发布、故障应急、服务响应、优化提升各自对应独立微服务，可独立演进与扩缩容。
- **工具可插拔**：Prometheus、Zabbix、Jenkins、ArgoCD、Ansible、云管平台等通过适配层（SPI）接入，业务服务不直接依赖具体工具。

## 2. 分层架构
| 层级 | 组件 |
|---|---|
| 接入层 | Web 门户（React + TS）、客户大屏、移动值班端、Open API |
| 网关层 | Spring Cloud Gateway、Sentinel 限流熔断、统一鉴权、灰度路由、API 审计 |
| 业务微服务 | ops-customer、ops-cmdb、ops-maintenance、ops-change、ops-incident、ops-itsm、ops-optimize、ops-workbench |
| 平台公共服务 | ops-auth、ops-system、ops-workflow（Flowable）、ops-notify、ops-job（XXL-JOB）、ops-file |
| 工具适配层 | adapter-prometheus / zabbix / jenkins / ansible / cloud / skywalking / elk |
| 基础设施 | Nacos、MySQL 8 + ShardingSphere、Redis Cluster、RocketMQ、Elasticsearch、MinIO、Kubernetes |

## 3. 技术选型
| 类别 | 选型 |
|---|---|
| 基础框架 | JDK 17、Spring Boot 3.2、Spring Cloud 2023.0、Spring Cloud Alibaba 2023.0.1 |
| 注册/配置 | Nacos 2.3（命名空间区分 dev/test/prod） |
| 网关/容错 | Spring Cloud Gateway、Sentinel、OpenFeign、LoadBalancer |
| 安全 | Spring Authorization Server、OAuth2 + JWT、RBAC + 客户数据权限 |
| 数据 | MySQL 8、MyBatis-Plus、ShardingSphere（告警/指标按月分表）、Redis 7 |
| 消息/搜索 | RocketMQ 5、Elasticsearch 8 |
| 时序指标 | Prometheus + VictoriaMetrics |
| 流程/调度 | Flowable 7、XXL-JOB 2.4 |
| 可观测 | SkyWalking 9、ELK、Grafana |
| 部署 | Docker、Kubernetes、Helm、GitLab CI / ArgoCD |

## 4. 微服务清单
| 服务 | 端口 | 职责 | 核心表 | 核心接口 |
|---|---|---|---|---|
| ops-gateway | 8080 | 统一入口 | — | 路由、鉴权、限流、注入 X-Customer-Id |
| ops-auth | 9000 | 认证 | oauth_client, sys_token | POST /oauth2/token |
| ops-system | 9001 | 用户/租户/权限 | sys_user, sys_role, sys_menu, sys_tenant | /system/users, /system/roles |
| ops-customer | 9010 | 客户中心（载体） | customer, customer_contract, customer_sla | /customers, /customers/{id}/overview |
| ops-cmdb | 9011 | 资产、监控对象接入 | ci_asset, ci_relation, ci_collector | /cmdb/assets, /cmdb/onboarding |
| ops-maintenance | 9020 | 日常巡检、大屏展示 | insp_template, insp_task, insp_report, screen_layout | /inspections, /inspections/{id}/run, /screens |
| ops-change | 9030 | 部署发布、配置变更、基线整改、补丁管理 | chg_release, chg_config, chg_baseline, chg_patch | /releases, /config-changes, /baselines, /patches |
| ops-incident | 9040 | 监控告警、故障恢复、应急响应、容灾切换、故障分析 | alm_event, inc_ticket, emg_plan, dr_system, inc_postmortem | /alerts, /incidents, /plans/{id}/activate, /dr/{id}/switch |
| ops-itsm | 9050 | 用户服务请求、资源交付、值班排班 | itsm_request, itsm_delivery, duty_shift | /requests, /deliveries, /duty/shifts |
| ops-optimize | 9060 | 容量管理、健康度画像、数据分析 | cap_metric_daily, health_score, rpt_monthly | /capacity/forecast, /health/{customerId}, /analytics/kpi |
| ops-workflow | 9070 | 审批流 | ACT_*（Flowable） | /workflow/tasks, /workflow/approve |
| ops-notify | 9080 | 通知 | ntf_template, ntf_record | 消费 topic ops.notify |
| ops-duty | 9051 | 值班排班规则、班次计算、告警自动派单 | duty_config, duty_slot, duty_pool, duty_override, duty_handover | /duty/config, /duty/schedule, /duty/current, /duty/handover |
| ops-devops | 9090 | 制品包测试发布流水线 | dev_artifact, dev_pipeline_run, dev_stage_log, dev_chart_version | /artifacts, /artifacts/{id}/run, /charts/{id}/tag |
| ops-observability | 9091 | Metric/Trace/Log/Event 聚合查询 | obs_target, obs_event（指标/链路/日志存于 VictoriaMetrics/SkyWalking/ES） | /obs/metrics, /obs/traces, /obs/logs, /obs/events |
| ops-system(扩展) | 9001 | 部门、角色、账号、日志审计、批量导出 | sys_dept, sys_role_menu, sys_role_scope, sys_audit_log, sys_export_task | /system/depts, /system/audit-logs, /system/exports |

## 5. Maven 工程结构
```
ops-platform/
├── pom.xml
├── ops-common/
│   ├── ops-common-core/        # R<T>、异常、CustomerContext
│   ├── ops-common-web/         # 全局异常、参数校验、TraceId
│   ├── ops-common-security/    # 资源服务器、权限注解、客户数据权限
│   ├── ops-common-mybatis/     # MyBatis-Plus、客户(租户)拦截器、审计字段
│   ├── ops-common-redis/       # 缓存、Redisson 分布式锁
│   ├── ops-common-mq/          # RocketMQ 封装、领域事件
│   └── ops-common-feign/       # Feign + Sentinel 降级、Header 透传
├── ops-api/                    # 各服务 Feign 接口与 DTO
├── ops-gateway/
├── ops-auth/
├── ops-modules/
│   ├── ops-system/  ops-customer/  ops-cmdb/  ops-maintenance/
│   ├── ops-change/  ops-incident/  ops-itsm/  ops-optimize/
│   └── ops-workflow/  ops-notify/
├── ops-adapter/                # adapter-prometheus / zabbix / jenkins / ansible / cloud
├── ops-job/                    # XXL-JOB 执行器：巡检、容量计算、报表
├── ops-web/                    # 前端（本原型）
└── deploy/                     # docker-compose / Helm / SQL
```
单服务内部分层：`controller / service / domain / mapper / convert(MapStruct) / listener(MQ) / adapter / config`。

## 6. 关键链路
1. **客户维度隔离**：网关解析 Token 与 `X-Customer-Id` → CustomerContext → Feign 透传 → MyBatis-Plus 租户插件自动追加 `customer_id` 条件。
2. **告警 → 故障 → 复盘**：监控 Webhook → adapter → MQ `ops.alert.raw` → ops-incident 去重收敛 → P1/P2 升级故障单 → 关闭后发布 PostmortemEvent → ops-optimize 更新健康度。
3. **变更审批发布**：ops-change 发布单 → Flowable 审批 → adapter-jenkins/ArgoCD 执行 → 回调更新状态 → 失败自动回滚并通知。
4. **资源交付闭环**：ops-itsm 申请 → 审批 → adapter-cloud 编排 → AssetCreatedEvent → ops-cmdb 自动纳管并下发采集 Agent。
5. **巡检调度**：XXL-JOB 触发 → ops-maintenance 下发 Ansible 剧本 → 生成报告 → 异常项一键转服务工单。

## 7. 接口与开发约定
- RESTful，统一返回 `{ code, msg, data, traceId }`；分页 `pageNum / pageSize`。
- 所有业务请求携带 `Authorization` 与 `X-Customer-Id`。
- 通用字段：`id, customer_id, create_by, create_time, update_by, update_time, deleted`。
- 服务间同步调用用 OpenFeign，跨板块状态联动优先使用 MQ 领域事件。
- 配置统一放 Nacos：`${service}-${profile}.yaml`，敏感配置加密。

## 8. 角色与数据权限
| 角色 | 数据范围 | 主要功能 |
|---|---|---|
| L1运维工程师 | 全部客户 | 值班工作台、巡检、告警受理、服务请求 |
| L2运维工程师 | 全部客户 | 变更实施、故障应急全流程、优化提升 |
| 交付Leader | 指定客户 | 交付LD工作台、变更发布、资源交付、产研平台 |
| 区域PM | 负责区域客户 | 区域PM工作台、SLA、服务质量分析 |
| 客户 | 指定客户（本单位） | 服务请求、大屏、健康度、数据分析 |
| 项目开发 | 指定客户 | 制品包测试发布、可观测中心 |
| 管理员 | 全部客户 | 全部功能及系统管理 |
权限模型：RBAC 菜单/按钮权限（sys_role_menu）+ 数据范围（sys_role_scope：ALL / REGION / CUSTOMER），由 ops-common-security 的数据权限拦截器追加 customer_id 条件。

## 9. 值班与告警派单
- 排班规则可配置：班次（支持跨天）、主值班池/备岗池、轮换方式（按班/按天/按周）、起始日期、超时升级分钟数、交接班是否必填；单个班次可人工调整。
- 派单：ops-incident 消费告警事件时调用 ops-duty `/duty/current` 获取当班主值班，开启“告警自动派单”时将所有客户告警派给当班工程师；开启“非值班无工单”时，非值班工程师的个人待办队列为空。
- 超时未认领：XXL-JOB 每分钟扫描，超过阈值通知备岗。

## 10. 产研平台
- 制品流水线：代码拉取(GitLab) → 构建(Maven) → 生成 Dockerfile(模板引擎) → 镜像推送 Harbor → 生成 Chart 包(Helm) → 推送 ChartMuseum → 发布测试环境(helm upgrade) → 接口测试(契约/冒烟) → 漏洞扫描(Trivy，质量门禁) → 更新 Chart 版本标记(tested)。由 Jenkins/Tekton 执行，阶段状态回调 ops-devops。
- 可观测中心：Metric(Prometheus/VictoriaMetrics)、Trace(SkyWalking)、Log(ELK/Loki)、Event(告警、发布、配置变更、K8s 事件) 按“对象（基础设施/应用）+ 时间窗”统一聚合，通过 TraceId 关联日志。
