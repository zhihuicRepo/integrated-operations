# 05 部署拓扑：docker-compose 与 Helm

> 本分册为部署设计说明与配置模板，镜像版本、资源规格需在立项时按实际环境核对；文中示例未在目标环境实测，交付团队需完成部署验证。

## 1. 部署拓扑

```
                    ┌──────────────────────── 用户浏览器 ────────────────────────┐
                                           │ HTTPS
                              ┌────────────▼────────────┐
                              │ Ingress / Nginx (前端静态) │
                              └──────┬───────────┬──────┘
                                 /   │      /api │  /open
                              ┌──────▼───────────▼──────┐
                              │   ops-gateway ×2 (8080)  │── Sentinel
                              └──────────┬──────────────┘
          ┌──────────┬──────────┬────────┼─────────┬──────────┬───────────┐
       auth/system customer/cmdb maintenance change incident itsm/duty optimize
       workflow    notify/file   devops    observability   adapter   workbench
          └──────────┴──────────┴────────┬─────────┴──────────┴───────────┘
     ┌──────────┬──────────┬─────────────┼─────────────┬──────────┬──────────┐
   Nacos     MySQL 8   Redis 7      RocketMQ 5     XXL-JOB    MinIO   ES / SkyWalking
 (注册+配置)  (主从)    (Cluster)   (Namesrv+Broker)  Admin   (文件)   (日志/链路)
```

| 层 | 组件 | 开发（compose） | 生产（K8s） |
|---|---|---|---|
| 接入 | Nginx/Ingress | 1 | Ingress Controller ×2 + 证书 |
| 网关 | ops-gateway | 1 | 2~6（HPA） |
| 业务 | 18 个服务 | 各 1 | 核心服务 2+，incident/notify HPA |
| 中间件 | Nacos | 单机 | 3 节点集群（外部 MySQL） |
| | MySQL | 单机 | 主从 / 云 RDS（推荐外部托管） |
| | Redis | 单机 | Cluster / 云 Redis |
| | RocketMQ | 单机 namesrv+broker | 2 主 2 从 |
| | ES / SkyWalking | 单机 | 3 节点 ES + OAP×2 |
| | MinIO | 单机 | 4 节点分布式 / 云对象存储 |

**启动顺序**：MySQL → Nacos → Redis/RocketMQ/MinIO/ES → SkyWalking OAP → XXL-JOB Admin → auth/system → 其他业务服务 → gateway → 前端 Nginx。

## 2. docker-compose（开发/演示环境）

### 2.1 目录结构
```
deploy/compose/
├── docker-compose.yml          # 中间件 + 服务 + 前端
├── .env                        # 配置项（见 2.3）
├── mysql/init/                 # 01_create_db.sql、02_schema_*.sql、03_init_data.sql（来自 02/03 分册）
├── nacos/init/                 # 导入的配置 zip
├── rocketmq/broker.conf
└── nginx/default.conf
```

### 2.2 docker-compose.yml
```yaml
name: ops-platform

x-service: &svc
  restart: unless-stopped
  networks: [ops]
  environment: &svc-env
    NACOS_ADDR: nacos:8848
    NACOS_NS: ${NACOS_NS}
    NACOS_PASSWORD: ${NACOS_PASSWORD}
    DB_HOST: mysql
    DB_PASSWORD: ${DB_APP_PASSWORD}
    REDIS_HOST: redis
    REDIS_PASSWORD: ${REDIS_PASSWORD}
    MQ_NAMESRV: rocketmq-namesrv:9876
    XXL_TOKEN: ${XXL_TOKEN}
    TZ: Asia/Shanghai
    JAVA_TOOL_OPTIONS: >-
      -XX:MaxRAMPercentage=75
      -javaagent:/skywalking/agent/skywalking-agent.jar
      -Dskywalking.collector.backend_service=skywalking-oap:11800
  depends_on:
    nacos: { condition: service_healthy }
    redis: { condition: service_started }
    rocketmq-broker: { condition: service_started }
  deploy:
    resources:
      limits: { memory: ${SVC_MEM_LIMIT} }

services:
  # ---------------- 中间件 ----------------
  mysql:
    image: mysql:8.0
    restart: unless-stopped
    networks: [ops]
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      TZ: Asia/Shanghai
    command: --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci --lower_case_table_names=1
    volumes:
      - mysql-data:/var/lib/mysql
      - ./mysql/init:/docker-entrypoint-initdb.d:ro
    ports: ["${MYSQL_PORT}:3306"]
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-uroot", "-p${MYSQL_ROOT_PASSWORD}"]
      interval: 10s
      retries: 10

  nacos:
    image: nacos/nacos-server:v2.3.2
    restart: unless-stopped
    networks: [ops]
    environment:
      MODE: standalone
      SPRING_DATASOURCE_PLATFORM: mysql
      MYSQL_SERVICE_HOST: mysql
      MYSQL_SERVICE_DB_NAME: nacos_config
      MYSQL_SERVICE_USER: ops_app
      MYSQL_SERVICE_PASSWORD: ${DB_APP_PASSWORD}
      NACOS_AUTH_ENABLE: "true"
      NACOS_AUTH_TOKEN: ${NACOS_AUTH_TOKEN}
      NACOS_AUTH_IDENTITY_KEY: ops
      NACOS_AUTH_IDENTITY_VALUE: ${NACOS_IDENTITY_VALUE}
    depends_on:
      mysql: { condition: service_healthy }
    ports: ["8848:8848", "9848:9848"]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8848/nacos/v1/console/health/readiness"]
      interval: 10s
      retries: 20

  redis:
    image: redis:7.2
    restart: unless-stopped
    networks: [ops]
    command: redis-server --requirepass ${REDIS_PASSWORD} --appendonly yes
    volumes: [redis-data:/data]

  rocketmq-namesrv:
    image: apache/rocketmq:5.1.4
    restart: unless-stopped
    networks: [ops]
    command: sh mqnamesrv

  rocketmq-broker:
    image: apache/rocketmq:5.1.4
    restart: unless-stopped
    networks: [ops]
    command: sh mqbroker -n rocketmq-namesrv:9876 -c /home/rocketmq/broker.conf
    volumes:
      - ./rocketmq/broker.conf:/home/rocketmq/broker.conf:ro
      - mq-data:/home/rocketmq/store
    depends_on: [rocketmq-namesrv]

  rocketmq-dashboard:
    image: apacherocketmq/rocketmq-dashboard:latest
    networks: [ops]
    environment:
      JAVA_OPTS: -Drocketmq.namesrv.addr=rocketmq-namesrv:9876
    ports: ["${MQ_DASHBOARD_PORT}:8080"]

  minio:
    image: minio/minio:latest
    restart: unless-stopped
    networks: [ops]
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_PASSWORD}
    volumes: [minio-data:/data]
    ports: ["9001:9001"]

  elasticsearch:
    image: elasticsearch:8.11.3
    networks: [ops]
    environment:
      discovery.type: single-node
      xpack.security.enabled: "false"
      ES_JAVA_OPTS: -Xms1g -Xmx1g
    volumes: [es-data:/usr/share/elasticsearch/data]

  skywalking-oap:
    image: apache/skywalking-oap-server:9.7.0
    networks: [ops]
    environment:
      SW_STORAGE: elasticsearch
      SW_STORAGE_ES_CLUSTER_NODES: elasticsearch:9200
    depends_on: [elasticsearch]

  skywalking-ui:
    image: apache/skywalking-ui:9.7.0
    networks: [ops]
    environment:
      SW_OAP_ADDRESS: http://skywalking-oap:12800
    ports: ["${SW_UI_PORT}:8080"]

  sentinel:
    image: bladex/sentinel-dashboard:1.8.6
    networks: [ops]
    ports: ["8858:8858"]

  job-admin:
    image: xuxueli/xxl-job-admin:2.4.1
    restart: unless-stopped
    networks: [ops]
    environment:
      PARAMS: >-
        --spring.datasource.url=jdbc:mysql://mysql:3306/xxl_job?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai
        --spring.datasource.username=ops_app
        --spring.datasource.password=${DB_APP_PASSWORD}
        --xxl.job.accessToken=${XXL_TOKEN}
    depends_on:
      mysql: { condition: service_healthy }
    ports: ["8088:8080"]

  # ---------------- 业务服务（镜像来自 Harbor）----------------
  ops-auth:        { <<: *svc, image: "${REGISTRY}/ops-auth:${TAG}" }
  ops-system:      { <<: *svc, image: "${REGISTRY}/ops-system:${TAG}" }
  ops-customer:    { <<: *svc, image: "${REGISTRY}/ops-customer:${TAG}" }
  ops-cmdb:        { <<: *svc, image: "${REGISTRY}/ops-cmdb:${TAG}" }
  ops-workbench:   { <<: *svc, image: "${REGISTRY}/ops-workbench:${TAG}" }
  ops-maintenance: { <<: *svc, image: "${REGISTRY}/ops-maintenance:${TAG}" }
  ops-change:      { <<: *svc, image: "${REGISTRY}/ops-change:${TAG}" }
  ops-incident:    { <<: *svc, image: "${REGISTRY}/ops-incident:${TAG}" }
  ops-itsm:        { <<: *svc, image: "${REGISTRY}/ops-itsm:${TAG}" }
  ops-optimize:    { <<: *svc, image: "${REGISTRY}/ops-optimize:${TAG}" }
  ops-workflow:    { <<: *svc, image: "${REGISTRY}/ops-workflow:${TAG}" }
  ops-notify:      { <<: *svc, image: "${REGISTRY}/ops-notify:${TAG}" }
  ops-file:
    <<: *svc
    image: "${REGISTRY}/ops-file:${TAG}"
    environment:
      <<: *svc-env
      MINIO_ENDPOINT: http://minio:9000
      MINIO_ACCESS_KEY: ${MINIO_USER}
      MINIO_SECRET_KEY: ${MINIO_PASSWORD}
  ops-devops:      { <<: *svc, image: "${REGISTRY}/ops-devops:${TAG}" }
  ops-observability: { <<: *svc, image: "${REGISTRY}/ops-observability:${TAG}" }
  ops-adapter:     { <<: *svc, image: "${REGISTRY}/ops-adapter:${TAG}" }
  ops-gateway:
    <<: *svc
    image: "${REGISTRY}/ops-gateway:${TAG}"
    ports: ["${GATEWAY_PORT}:8080"]

  # ---------------- 前端 ----------------
  ops-web:
    image: "${REGISTRY}/ops-web:${TAG}"     # 原型 app/frontend 构建产物 + nginx
    networks: [ops]
    volumes: [./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro]
    depends_on: [ops-gateway]
    ports: ["${WEB_PORT}:80"]

networks:
  ops: {}

volumes:
  mysql-data: {}
  redis-data: {}
  mq-data: {}
  minio-data: {}
  es-data: {}
```
> 业务镜像需内置 SkyWalking Agent 于 `/skywalking/agent`（Dockerfile 基础镜像统一提供）。

### 2.3 .env 配置项
| 变量 | 示例 | 说明 |
|---|---|---|
| REGISTRY | harbor.example.com/ops | 镜像仓库 |
| TAG | 1.0.0 | 业务镜像版本 |
| NACOS_NS | ops-dev | Nacos 命名空间 |
| NACOS_PASSWORD | （密钥） | Nacos 账号密码 |
| NACOS_AUTH_TOKEN | （≥32 位 Base64） | Nacos 鉴权密钥 |
| NACOS_IDENTITY_VALUE | （密钥） | Nacos 服务间身份 |
| MYSQL_ROOT_PASSWORD | （密钥） | root 密码，仅初始化用 |
| DB_APP_PASSWORD | （密钥） | 应用账号 ops_app 密码 |
| REDIS_PASSWORD | （密钥） | Redis 密码 |
| XXL_TOKEN | （密钥） | XXL-JOB 调度通信 Token |
| MINIO_USER / MINIO_PASSWORD | （密钥） | MinIO 账号 |
| SVC_MEM_LIMIT | 768m | 单服务内存上限 |
| MYSQL_PORT | 3306 | 宿主映射端口 |
| GATEWAY_PORT | 8080 | 网关对外端口 |
| WEB_PORT | 80 | 前端端口 |
| SW_UI_PORT | 8090 | SkyWalking UI |
| MQ_DASHBOARD_PORT | 8180 | RocketMQ 控制台 |

> 密钥类变量不得提交到 Git，使用 `.env.example` 提供空模板。整套开发环境建议宿主机 ≥ 16C/32G。

### 2.4 nginx/default.conf
```nginx
server {
  listen 80;
  root /usr/share/nginx/html;
  location / { try_files $uri $uri/ /index.html; }
  location /api/  { proxy_pass http://ops-gateway:8080; proxy_set_header X-Real-IP $remote_addr; }
  location /open/ { proxy_pass http://ops-gateway:8080; }
  location /ws/   { proxy_pass http://ops-gateway:8080; proxy_http_version 1.1;
                    proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade"; }
}
```

### 2.5 命令
```bash
cp .env.example .env && vi .env
docker compose up -d mysql nacos redis rocketmq-namesrv rocketmq-broker minio elasticsearch
# 在 Nacos 控制台导入 04 分册配置（或执行 nacos/init/import.sh）
docker compose up -d skywalking-oap skywalking-ui sentinel job-admin
docker compose up -d ops-auth ops-system
docker compose up -d          # 其余全部
docker compose ps && docker compose logs -f ops-gateway
```

---

## 3. Helm（K8s 生产环境）

### 3.1 Chart 结构（umbrella chart）
```
deploy/helm/ops-platform/
├── Chart.yaml                     # dependencies 声明子 chart
├── values.yaml                    # 全局默认值
├── values-test.yaml / values-prod.yaml
├── templates/
│   ├── _helpers.tpl
│   ├── namespace.yaml
│   ├── secret-common.yaml          # DB/Redis/Nacos/XXL 密钥（或 ExternalSecret）
│   ├── configmap-common.yaml       # NACOS_ADDR、NACOS_NS 等非敏感环境变量
│   ├── ingress.yaml
│   └── job-db-migrate.yaml         # pre-install/pre-upgrade Hook：Flyway 迁移
└── charts/
    ├── ops-service/                # 通用微服务子 chart（所有 Java 服务复用，alias 实例化）
    │   └── templates/ deployment.yaml service.yaml hpa.yaml pdb.yaml servicemonitor.yaml
    ├── ops-web/                    # 前端 nginx
    └── middleware/                 # 可选：内置 nacos/redis/rocketmq/xxl-job（生产建议外部）
```

**Chart.yaml（节选）**
```yaml
apiVersion: v2
name: ops-platform
version: 1.0.0
appVersion: "1.0.0"
dependencies:
  - { name: ops-service, alias: gateway,   version: 1.0.0, repository: file://charts/ops-service }
  - { name: ops-service, alias: auth,      version: 1.0.0, repository: file://charts/ops-service }
  - { name: ops-service, alias: system,    version: 1.0.0, repository: file://charts/ops-service }
  - { name: ops-service, alias: incident,  version: 1.0.0, repository: file://charts/ops-service }
  # ……customer/cmdb/workbench/maintenance/change/itsm/optimize/workflow/notify/file/devops/observability/adapter 同理
  - { name: ops-web,     version: 1.0.0, repository: file://charts/ops-web }
  - { name: middleware,  version: 1.0.0, repository: file://charts/middleware, condition: middleware.enabled }
```

### 3.2 values.yaml（全局 + 单服务示例）
```yaml
global:
  imageRegistry: harbor.example.com/ops
  imageTag: "1.0.0"
  imagePullSecrets: [harbor-cred]
  namespace: ops-prod
  nacos:
    addr: nacos-headless.middleware:8848
    namespace: ops-prod
  externalMiddleware:          # 生产推荐使用外部托管
    mysqlHost: rds.internal
    redisHost: redis.internal
    mqNamesrv: "mq-ns-0.internal:9876;mq-ns-1.internal:9876"
  existingSecret: ops-common-secret
  skywalking:
    enabled: true
    oap: skywalking-oap.observability:11800
  javaOpts: "-XX:MaxRAMPercentage=75 -XX:+UseG1GC"

middleware:
  enabled: false

ingress:
  enabled: true
  className: nginx
  host: ops.example.com
  tls: { enabled: true, secretName: ops-tls }
  annotations:
    nginx.ingress.kubernetes.io/proxy-body-size: 200m

gateway:
  serviceName: ops-gateway
  port: 8080
  replicaCount: 2
  resources:
    requests: { cpu: 500m, memory: 768Mi }
    limits:   { cpu: "2",  memory: 1536Mi }
  hpa: { enabled: true, minReplicas: 2, maxReplicas: 6, targetCPU: 70 }

incident:
  serviceName: ops-incident
  port: 9040
  replicaCount: 2
  resources:
    requests: { cpu: 500m, memory: 1Gi }
    limits:   { cpu: "2",  memory: 2Gi }
  hpa: { enabled: true, minReplicas: 2, maxReplicas: 8, targetCPU: 65 }
  extraEnv:
    - { name: XXL_EXECUTOR_PORT, value: "9999" }

ops-web:
  replicaCount: 2
  image: { repository: ops-web }
```

### 3.3 ops-service 子 chart 默认 values 与说明
```yaml
serviceName: ""                # 必填，同 spring.application.name
image:
  repository: ""               # 默认 = serviceName
  tag: ""                      # 默认 = global.imageTag
  pullPolicy: IfNotPresent
port: 8080
replicaCount: 1
resources:
  requests: { cpu: 250m, memory: 512Mi }
  limits:   { cpu: "1",  memory: 1Gi }
hpa:
  enabled: false
  minReplicas: 1
  maxReplicas: 3
  targetCPU: 70
  targetMemory: 80
probes:
  startup:   { path: /actuator/health/liveness,  failureThreshold: 30, periodSeconds: 5 }
  liveness:  { path: /actuator/health/liveness,  periodSeconds: 10 }
  readiness: { path: /actuator/health/readiness, periodSeconds: 5 }
pdb: { enabled: true, minAvailable: 1 }
extraEnv: []
nodeSelector: {}
tolerations: []
affinity:
  podAntiAffinity: soft        # 同服务 Pod 尽量分散节点
serviceMonitor: { enabled: true, path: /actuator/prometheus, interval: 30s }
terminationGracePeriodSeconds: 40   # 配合 Nacos 优雅下线
```

| 配置项 | 默认 | 说明 |
|---|---|---|
| global.imageRegistry / imageTag | — | 统一镜像仓库与版本，服务可单独覆盖 |
| global.nacos.addr / namespace | — | 注入环境变量 NACOS_ADDR / NACOS_NS |
| global.externalMiddleware.* | — | 外部 MySQL/Redis/MQ 地址，注入 DB_HOST 等 |
| global.existingSecret | ops-common-secret | 引用已存在 Secret（DB_PASSWORD、REDIS_PASSWORD、NACOS_PASSWORD、XXL_TOKEN、JWT 私钥） |
| global.skywalking.enabled | true | 是否注入 javaagent 参数 |
| middleware.enabled | false | true 时安装内置中间件（仅测试环境） |
| ingress.* | — | 域名、TLS、上传大小 |
| {svc}.replicaCount | 1 | 副本数（HPA 开启后为初始值） |
| {svc}.resources | 见上 | CPU/内存请求与上限 |
| {svc}.hpa.* | 关闭 | 自动扩缩容阈值 |
| {svc}.probes.* | actuator | 启动/存活/就绪探针 |
| {svc}.pdb | minAvailable 1 | 滚动升级与节点维护时保障可用 |
| {svc}.extraEnv | [] | 额外环境变量 |
| {svc}.serviceMonitor | 开启 | Prometheus Operator 采集 |
| ops-web.* | — | 前端副本、镜像 |

**建议副本（生产）**：gateway 2–6、auth 2、incident 2–8、notify 2–6、itsm 2、change 2、其余 2；adapter 按告警量 2–4。

### 3.4 部署命令
```bash
kubectl create ns ops-prod
kubectl -n ops-prod create secret docker-registry harbor-cred --docker-server=harbor.example.com --docker-username=... --docker-password=...
kubectl -n ops-prod create secret generic ops-common-secret \
  --from-literal=DB_PASSWORD=... --from-literal=REDIS_PASSWORD=... \
  --from-literal=NACOS_PASSWORD=... --from-literal=XXL_TOKEN=... \
  --from-file=jwt-private.pem=./jwt/private.pem
helm dependency update deploy/helm/ops-platform
helm upgrade --install ops deploy/helm/ops-platform -n ops-prod -f deploy/helm/ops-platform/values-prod.yaml --wait --timeout 15m
helm -n ops-prod history ops         # 回滚：helm rollback ops <REVISION>
```
CI/CD 推荐：Jenkins 构建镜像推 Harbor → 修改 GitOps 仓库 values 的 imageTag → ArgoCD 同步。

### 3.5 上线检查
- [ ] 所有 Pod Ready，Nacos 服务列表 18 个服务健康。
- [ ] Flyway 迁移 Job 成功；XXL-JOB 执行器在线。
- [ ] 通过 Ingress 登录、查询工单、告警 Webhook 入库并派单链路通。
- [ ] SkyWalking 可见跨服务链路；Prometheus 可采集 actuator 指标。
- [ ] 删除单个 Pod 后业务无中断（PDB + 多副本）。
