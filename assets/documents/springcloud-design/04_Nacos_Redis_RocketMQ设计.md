# 04 Nacos / Redis / RocketMQ 设计

## 1. Nacos 配置中心与注册中心

### 1.1 命名空间与分组
| 命名空间 ID | 用途 | 说明 |
|---|---|---|
| ops-dev | 开发 | 开发人员可写 |
| ops-test | 测试 | CI 自动发布 |
| ops-prod | 生产 | 仅运维管理员可改，开启配置变更审计 |

| Group | 内容 |
|---|---|
| OPS_COMMON | 公共配置（数据源模板、Redis、MQ、安全、Sentinel 默认值） |
| OPS_SERVICE | 各服务私有配置 |
| OPS_GATEWAY | 网关路由、限流、白名单 |
| SENTINEL_GROUP | Sentinel 规则持久化 |

服务注册统一 `group=OPS_SERVICE`，`cluster-name` 按机房（如 `SH-A`）。

### 1.2 服务 bootstrap（application.yaml 引用方式）
```yaml
spring:
  application:
    name: ops-incident
  config:
    import:
      - optional:nacos:common-datasource.yaml?group=OPS_COMMON
      - optional:nacos:common-redis.yaml?group=OPS_COMMON
      - optional:nacos:common-mq.yaml?group=OPS_COMMON
      - optional:nacos:common-security.yaml?group=OPS_COMMON
      - optional:nacos:common-sentinel.yaml?group=OPS_COMMON
      - nacos:ops-incident.yaml?group=OPS_SERVICE&refreshEnabled=true
  cloud:
    nacos:
      server-addr: ${NACOS_ADDR:nacos:8848}
      username: ${NACOS_USER:nacos}
      password: ${NACOS_PASSWORD}
      discovery:
        namespace: ${NACOS_NS:ops-dev}
        group: OPS_SERVICE
      config:
        namespace: ${NACOS_NS:ops-dev}
        file-extension: yaml
```

### 1.3 公共配置
**common-datasource.yaml**
```yaml
spring:
  datasource:
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: jdbc:mysql://${DB_HOST:mysql}:3306/${ops.db.name}?useUnicode=true&characterEncoding=utf8&serverTimezone=Asia/Shanghai&rewriteBatchedStatements=true
    username: ${DB_USER:ops_app}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5
      connection-timeout: 3000
      max-lifetime: 1800000
mybatis-plus:
  global-config:
    db-config:
      id-type: ASSIGN_ID
      logic-delete-field: deleted
  configuration:
    map-underscore-to-camel-case: true
ops:
  tenant:
    enabled: true
    column: customer_id
    ignore-tables: customer,sys_dept,sys_role,sys_menu,sys_role_menu,sys_user,sys_user_role,sys_user_scope,sys_dict
```
**common-redis.yaml**
```yaml
spring:
  data:
    redis:
      host: ${REDIS_HOST:redis}
      port: 6379
      password: ${REDIS_PASSWORD}
      database: 0
      lettuce:
        pool: { max-active: 32, max-idle: 16, min-idle: 4 }
redisson:
  lock-watchdog-timeout: 30000
```
**common-mq.yaml**
```yaml
rocketmq:
  name-server: ${MQ_NAMESRV:rocketmq-namesrv:9876}
  producer:
    group: PG_${spring.application.name}
    send-message-timeout: 3000
    retry-times-when-send-failed: 2
  consumer:
    pull-batch-size: 16
ops:
  mq:
    topic-prefix: ""          # 多环境共享集群时可设为 DEV_/TEST_
```
**common-security.yaml**
```yaml
ops:
  security:
    jwt:
      issuer: ops-auth
      public-key-location: classpath:jwt/public.pem   # 私钥仅 auth 服务挂载 Secret
      access-token-ttl: 7200       # 秒
      refresh-token-ttl: 604800
    ignore-urls:
      - /auth/login
      - /auth/refresh
      - /actuator/health/**
      - /v3/api-docs/**
    password:
      max-retry: 5
      lock-minutes: 30
      expire-days: 90
```
**common-sentinel.yaml**
```yaml
spring:
  cloud:
    sentinel:
      transport:
        dashboard: ${SENTINEL_DASHBOARD:sentinel:8858}
      datasource:
        flow:
          nacos:
            server-addr: ${NACOS_ADDR:nacos:8848}
            namespace: ${NACOS_NS:ops-dev}
            data-id: ${spring.application.name}-flow-rules.json
            group-id: SENTINEL_GROUP
            rule-type: flow
        degrade:
          nacos:
            server-addr: ${NACOS_ADDR:nacos:8848}
            namespace: ${NACOS_NS:ops-dev}
            data-id: ${spring.application.name}-degrade-rules.json
            group-id: SENTINEL_GROUP
            rule-type: degrade
feign:
  sentinel:
    enabled: true
```

### 1.4 服务私有配置示例
**ops-incident.yaml**
```yaml
server:
  port: 9040
ops:
  db:
    name: ops_incident
  alert:
    dedup-window-seconds: 300      # 指纹去重窗口
    storm-threshold: 50            # 1 分钟同客户超过即聚合为告警风暴
    auto-ticket-levels: [P1, P2]   # 自动生成工单的级别
  ticket:
    no-prefix: INC
xxl:
  job:
    admin-addresses: http://job-admin:8088/xxl-job-admin
    executor:
      appname: ops-incident
      port: 9999
    access-token: ${XXL_TOKEN}
```
**ops-itsm.yaml（含值班）**
```yaml
server: { port: 9050 }
ops:
  db: { name: ops_itsm }
  duty:
    cache-ttl-seconds: 300
    remind-before-minutes: 10
```
**ops-devops.yaml**
```yaml
server: { port: 9090 }
ops:
  db: { name: ops_devops }
  pipeline:
    jenkins-url: ${JENKINS_URL}
    jenkins-token: ${JENKINS_TOKEN}
    argocd-url: ${ARGOCD_URL}
    harbor-url: ${HARBOR_URL}
    callback-secret: ${PIPELINE_CALLBACK_SECRET}
```

### 1.5 网关路由（ops-gateway.yaml，Group=OPS_GATEWAY）
```yaml
spring:
  cloud:
    gateway:
      default-filters:
        - name: RequestRateLimiter
          args:
            redis-rate-limiter.replenishRate: 50
            redis-rate-limiter.burstCapacity: 100
            key-resolver: "#{@userKeyResolver}"
      routes:
        - { id: auth,        uri: lb://ops-auth,          predicates: [Path=/api/auth/**],        filters: [StripPrefix=1] }
        - { id: system,      uri: lb://ops-system,        predicates: [Path=/api/system/**],      filters: [StripPrefix=1] }
        - { id: customer,    uri: lb://ops-customer,      predicates: [Path=/api/customer/**],    filters: [StripPrefix=1] }
        - { id: cmdb,        uri: lb://ops-cmdb,          predicates: [Path=/api/cmdb/**],        filters: [StripPrefix=1] }
        - { id: workbench,   uri: lb://ops-workbench,     predicates: [Path=/api/workbench/**],   filters: [StripPrefix=1] }
        - { id: maintenance, uri: lb://ops-maintenance,   predicates: [Path=/api/maintenance/**], filters: [StripPrefix=1] }
        - { id: change,      uri: lb://ops-change,        predicates: [Path=/api/change/**],      filters: [StripPrefix=1] }
        - { id: incident,    uri: lb://ops-incident,      predicates: [Path=/api/incident/**],    filters: [StripPrefix=1] }
        - { id: itsm,        uri: lb://ops-itsm,          predicates: [Path=/api/itsm/**,/api/duty/**], filters: [StripPrefix=1] }
        - { id: optimize,    uri: lb://ops-optimize,      predicates: [Path=/api/optimize/**],    filters: [StripPrefix=1] }
        - { id: workflow,    uri: lb://ops-workflow,      predicates: [Path=/api/workflow/**],    filters: [StripPrefix=1] }
        - { id: notify,      uri: lb://ops-notify,        predicates: [Path=/api/notify/**],      filters: [StripPrefix=1] }
        - { id: file,        uri: lb://ops-file,          predicates: [Path=/api/file/**],        filters: [StripPrefix=1] }
        - { id: devops,      uri: lb://ops-devops,        predicates: [Path=/api/devops/**],      filters: [StripPrefix=1] }
        - { id: obs,         uri: lb://ops-observability, predicates: [Path=/api/obs/**],         filters: [StripPrefix=1] }
        - { id: adapter,     uri: lb://ops-adapter,       predicates: [Path=/open/**] }   # 外部告警/回调接入，HMAC 鉴权
ops:
  gateway:
    cors-allowed-origins: ["https://ops.example.com"]
    whitelist: [/api/auth/login, /api/auth/refresh, /open/**]
```

### 1.6 Sentinel 规则示例（ops-incident-flow-rules.json）
```json
[
  {"resource": "POST:/alerts/webhook", "grade": 1, "count": 500, "limitApp": "default", "strategy": 0, "controlBehavior": 2, "maxQueueingTimeMs": 500},
  {"resource": "GET:/tickets", "grade": 1, "count": 200, "controlBehavior": 0}
]
```
降级规则：Feign 调用 `ops-cmdb` 慢调用比例 > 50%（RT>800ms）熔断 10 秒，降级返回空资产信息。

---

## 2. Redis 设计

### 2.1 部署
- 开发/测试：单节点；生产：Redis 7 Cluster（3 主 3 从）或哨兵。
- 序列化：Key 为 String，Value 为 JSON（Jackson），禁止 JDK 序列化。
- 禁止 `KEYS *`；批量删除使用 `SCAN` + 前缀；大 Key（>10KB / 元素>5000）需评审。

### 2.2 Key 设计表
| Key | 类型 | TTL | 所属服务 | 说明 |
|---|---|---|---|---|
| ops:auth:token:blacklist:{jti} | String | Token 剩余有效期 | auth/gateway | 登出、强制下线 |
| ops:auth:refresh:{userId}:{deviceId} | String | 7 天 | auth | Refresh Token |
| ops:auth:login:fail:{username} | String(计数) | 30 分钟 | auth | 登录失败锁定 |
| ops:auth:perm:{userId} | Hash | 2 小时 | auth/gateway | 权限标识、角色、数据范围（regions/customerIds/apps） |
| ops:auth:online | ZSet | — | auth | 在线用户，score=最后活跃时间 |
| ops:system:dict:{type} | Hash | 1 天 | system | 字典缓存，变更时删除 |
| ops:system:menu:tree:{roleId} | String | 1 天 | system | 菜单树 |
| ops:customer:info:{customerId} | Hash | 1 天 | customer | 客户基础信息、SLA |
| ops:duty:current:{customerId} | Hash | 300 秒 / 换班时主动刷新 | itsm | 当班主值/备值/班次/结束时间 |
| ops:duty:schedule:{customerId}:{yyyyMM} | String | 1 天 | itsm | 月排班表 |
| ops:workbench:{role}:{userId} | String | 60 秒 | workbench | 工作台聚合卡片 |
| ops:screen:{customerId}:{layoutId} | String | 30 秒 | maintenance | 大屏数据 |
| ops:alert:dedup:{fingerprint} | String | 300 秒 | incident | 告警去重窗口 |
| ops:alert:storm:{customerId}:{yyyyMMddHHmm} | String(计数) | 120 秒 | incident | 告警风暴检测 |
| ops:ticket:sla:timeout | ZSet | — | incident | 待响应工单，score=截止时间戳，SLA 任务扫描 |
| ops:seq:{prefix}:{yyyyMMdd} | String(INCR) | 2 天 | 各服务 | 业务编号序列 INC/REL/REQ/PL |
| ops:idem:{service}:{idempotencyKey} | String | 24 小时 | 各服务 | 接口幂等 |
| ops:mq:consumed:{group}:{msgKey} | String | 3 天 | 各消费者 | 消息消费幂等 |
| ops:lock:{biz}:{id} | Redisson Lock | 看门狗 30 秒 | 各服务 | 分布式锁，如 `ops:lock:release:{id}`、`ops:lock:duty:shift` |
| ops:rate:{userId} | 网关限流脚本 | — | gateway | 令牌桶 |
| ops:pipeline:run:{runId} | Hash | 1 天 | devops | 流水线实时状态，前端轮询/WebSocket 推送 |
| ops:notify:site:unread:{userId} | String(计数) | — | notify | 站内信未读数 |

### 2.3 缓存策略
- 读多写少数据（字典、菜单、客户、权限）：Cache-Aside，写库后删缓存；配合 MQ `OPS_CACHE_EVICT` 广播清理本地 Caffeine 二级缓存。
- 防穿透：空值缓存 60 秒；防击穿：热点 Key 互斥锁重建；防雪崩：TTL 增加 0~10% 随机抖动。
- 权限变更（角色/账号/数据范围修改）后立即删除 `ops:auth:perm:{userId}`。

---

## 3. RocketMQ 设计

### 3.1 部署与通用规则
- RocketMQ 5.1：NameServer×2、Broker 2 主 2 从（生产），Proxy 可选；开发单机。
- 消息 Key 必填业务主键（如 ticketNo），Tag 表示子事件类型。
- 消费端必须幂等（Redis `ops:mq:consumed` 或业务唯一键）。
- 默认重试 16 次（阶梯延时），超过进入 `%DLQ%{消费组}`，由 ops-system 的死信看板展示并支持人工重投。
- 消息体统一信封：
```json
{
  "eventId": "雪花ID",
  "eventType": "INCIDENT_CREATED",
  "customerId": 20001,
  "occurredAt": "2026-11-26T10:00:00+08:00",
  "traceId": "skywalking-trace-id",
  "operatorId": 1001,
  "payload": { }
}
```

### 3.2 Topic 清单
| Topic | 类型 | 生产者 | Tag | 消费者（消费组） | 用途 |
|---|---|---|---|---|---|
| OPS_ALERT_RAW | 普通 | adapter | PROMETHEUS/ZABBIX/SKYWALKING/CUSTOM | incident（CG_INCIDENT_ALERT_INGEST） | 原始告警接入，削峰 |
| OPS_ALERT_EVENT | 顺序（按 fingerprint 分区） | incident | FIRING/ACKED/RESOLVED | workbench（CG_WORKBENCH_REFRESH）、maintenance（CG_MAINT_SCREEN）、notify（CG_NOTIFY_ALERT） | 告警状态变化 |
| OPS_INCIDENT_EVENT | 顺序（按 ticketNo） | incident | CREATED/ASSIGNED/ESCALATED/RESOLVED/CLOSED | notify（CG_NOTIFY_INCIDENT）、workbench、optimize（CG_OPTIMIZE_STAT） | 工单生命周期 |
| OPS_POSTMORTEM_CREATED | 普通 | incident | — | optimize（CG_OPTIMIZE_PM）、notify | 复盘发布，纳入报告 |
| OPS_CHANGE_EVENT | 事务消息 | change | SUBMITTED/APPROVED/RELEASED/ROLLBACK | notify、observability（CG_OBS_EVENT）、workbench | 发布单状态；与库事务一致 |
| OPS_PIPELINE_CALLBACK | 普通 | adapter（Jenkins/ArgoCD 回调） | 阶段码 | devops（CG_DEVOPS_CALLBACK） | 外部流水线回调 |
| OPS_PIPELINE_EVENT | 顺序（按 runNo） | devops | 阶段码 + SUCCESS/FAILED | change（CG_CHANGE_PIPELINE，APPROVE 阶段生成发布单）、notify、observability | 流水线阶段推进 |
| OPS_ASSET_CREATED | 普通 | cmdb | HOST/DB/APP… | maintenance（CG_MAINT_ASSET 绑定巡检模板）、observability | 新资产纳管 |
| OPS_DUTY_EVENT | 普通 | itsm | SHIFT_CHANGED/HANDOVER/OVERRIDE | incident（CG_INCIDENT_DUTY 刷新派单对象）、notify、workbench | 换班/交接 |
| OPS_NOTIFY | 普通 | 各服务 | SMS/EMAIL/SITE/DINGTALK/WECOM | notify（CG_NOTIFY_SEND） | 统一发送通知 |
| OPS_AUDIT_LOG | 普通 | 各服务（审计 AOP 异步） | 模块名 | system（CG_SYSTEM_AUDIT） | 审计日志落库 |
| OPS_CACHE_EVICT | 广播消费 | system/customer/auth | DICT/MENU/PERM/CUSTOMER | 各服务（CG_{服务}_CACHE，BROADCASTING） | 本地缓存失效 |
| OPS_SLA_DELAY | 定时/延时消息 | incident | RESPONSE/RESOLVE | incident（CG_INCIDENT_SLA） | SLA 到期检查（与 XXL-JOB 扫描互为兜底） |

### 3.3 关键链路
1. **告警→工单→派单**：adapter 收 Webhook → `OPS_ALERT_RAW` → incident 去重/风暴聚合 → P1/P2 建工单 → 读 `ops:duty:current` 派给当班主值 → `OPS_INCIDENT_EVENT(ASSIGNED)` → notify 发站内信+短信 → 投递 `OPS_SLA_DELAY`（15 分钟）→ 未响应则改派备值并 `ESCALATED`。
2. **流水线→发布**：devops 推进 8 阶段 → `OPS_PIPELINE_EVENT(APPROVE)` → change 创建发布单并启动 Flowable 审批 → `OPS_CHANGE_EVENT(APPROVED)` 事务消息 → devops 执行生产发布 → observability 记录变更事件叠加到指标图。
3. **审计**：Controller `@AuditLog` 切面 → `OPS_AUDIT_LOG` → system 批量落库（每 200 条或 1 秒刷一次）。

### 3.4 消费参数建议
| 消费组 | 线程数 | 批量 | 最大重试 | 说明 |
|---|---|---|---|---|
| CG_INCIDENT_ALERT_INGEST | 32 | 16 | 3 | 高吞吐，失败进死信人工处理 |
| CG_NOTIFY_SEND | 16 | 1 | 5 | 第三方通道限速，失败记录 ntf_record.retry_count |
| CG_SYSTEM_AUDIT | 8 | 32 | 16 | 批量写入 |
| 顺序消费组 | 按队列 | 1 | 16（本地挂起重试） | 避免阻塞，超限写死信并告警 |
