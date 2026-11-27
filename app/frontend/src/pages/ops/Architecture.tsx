import { useState } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PageHeader, Panel, StatusBadge } from '@/components/ops/common';
import { cn } from '@/lib/utils';

const layers = [
  { name: '接入层', items: ['Web 门户 (React)', '客户大屏', '移动值班 App', 'Open API'] },
  { name: '网关层', items: ['Spring Cloud Gateway', '统一鉴权 / 限流 (Sentinel)', '灰度路由', 'API 审计'] },
  { name: '业务微服务', items: ['ops-customer 客户中心', 'ops-cmdb 资产配置', 'ops-maintenance 日常维护', 'ops-change 变更发布', 'ops-incident 故障应急', 'ops-itsm 服务响应', 'ops-optimize 优化提升', 'ops-workbench 工作台聚合'] },
  { name: '平台公共服务', items: ['ops-auth 认证授权 (OAuth2/JWT)', 'ops-system 用户/租户/权限', 'ops-workflow 流程引擎 (Flowable)', 'ops-notify 通知 (短信/邮件/IM)', 'ops-job 调度 (XXL-JOB)', 'ops-file 文件服务'] },
  { name: '工具集成适配层', items: ['Prometheus / Zabbix 监控', 'Jenkins / ArgoCD 发布', 'Ansible / SaltStack 执行', 'ELK / Loki 日志', 'SkyWalking APM', '云管 API'] },
  { name: '基础设施', items: ['Nacos 注册/配置中心', 'MySQL 8 + ShardingSphere', 'Redis Cluster', 'RocketMQ / Kafka', 'Elasticsearch', 'MinIO', 'Kubernetes'] },
];

const services = [
  { svc: 'ops-gateway', port: 8080, owner: '统一入口', tables: '—', apis: '路由、鉴权过滤器、限流、客户上下文注入 X-Customer-Id' },
  { svc: 'ops-auth', port: 9000, owner: '认证', tables: 'oauth_client, sys_token', apis: 'POST /oauth2/token, /auth/logout' },
  { svc: 'ops-system', port: 9001, owner: '用户/租户/权限', tables: 'sys_user, sys_role, sys_menu, sys_tenant', apis: '/system/users, /system/roles' },
  { svc: 'ops-customer', port: 9010, owner: '客户中心（载体）', tables: 'customer, customer_contract, customer_sla', apis: '/customers, /customers/{id}/overview' },
  { svc: 'ops-cmdb', port: 9011, owner: '资产 / 监控对象接入', tables: 'ci_asset, ci_relation, ci_collector', apis: '/cmdb/assets, /cmdb/onboarding' },
  { svc: 'ops-maintenance', port: 9020, owner: '巡检 / 大屏', tables: 'insp_template, insp_task, insp_report, screen_layout', apis: '/inspections, /inspections/{id}/run, /screens' },
  { svc: 'ops-change', port: 9030, owner: '发布 / 配置 / 基线 / 补丁', tables: 'chg_release, chg_config, chg_baseline, chg_patch', apis: '/releases, /config-changes, /baselines, /patches' },
  { svc: 'ops-incident', port: 9040, owner: '告警 / 故障 / 应急 / 容灾 / 分析', tables: 'alm_event, inc_ticket, emg_plan, dr_system, inc_postmortem', apis: '/alerts, /incidents, /plans/{id}/activate, /dr/{id}/switch' },
  { svc: 'ops-itsm', port: 9050, owner: '服务请求 / 资源交付 / 排班', tables: 'itsm_request, itsm_delivery, duty_shift', apis: '/requests, /deliveries, /duty/shifts' },
  { svc: 'ops-optimize', port: 9060, owner: '容量 / 健康度 / 数据分析', tables: 'cap_metric_daily, health_score, rpt_monthly', apis: '/capacity/forecast, /health/{customerId}, /analytics/kpi' },
  { svc: 'ops-workflow', port: 9070, owner: '审批流', tables: 'ACT_* (Flowable)', apis: '/workflow/tasks, /workflow/approve' },
  { svc: 'ops-notify', port: 9080, owner: '通知', tables: 'ntf_template, ntf_record', apis: 'MQ 消费 topic: ops.notify' },
];

const tree = `ops-platform/
├── pom.xml                          # 父 POM：Spring Boot 3.2 / Spring Cloud 2023.0 / Alibaba 2023.0.1
├── ops-common/                      # 公共模块
│   ├── ops-common-core/             # 统一返回 R<T>、异常、工具类、CustomerContext
│   ├── ops-common-web/              # 全局异常处理、参数校验、TraceId 透传
│   ├── ops-common-security/         # 资源服务器配置、@PreAuthorize 权限、数据权限(按客户)
│   ├── ops-common-mybatis/          # MyBatis-Plus、多客户(租户)拦截器、审计字段填充
│   ├── ops-common-redis/            # 缓存、分布式锁(Redisson)
│   ├── ops-common-mq/               # RocketMQ 生产/消费封装、事件模型
│   └── ops-common-feign/            # OpenFeign + Sentinel 降级、Header 透传
├── ops-api/                         # 各服务对外 Feign 接口与 DTO
│   ├── ops-api-customer/
│   ├── ops-api-cmdb/
│   └── ...
├── ops-gateway/                     # Spring Cloud Gateway
├── ops-auth/                        # Spring Authorization Server
├── ops-modules/
│   ├── ops-system/
│   ├── ops-customer/
│   ├── ops-cmdb/
│   ├── ops-maintenance/
│   ├── ops-change/
│   ├── ops-incident/
│   ├── ops-itsm/
│   ├── ops-optimize/
│   ├── ops-workflow/
│   └── ops-notify/
├── ops-adapter/                     # 工具集成适配（SPI 插件化）
│   ├── adapter-prometheus/
│   ├── adapter-zabbix/
│   ├── adapter-jenkins/
│   ├── adapter-ansible/
│   └── adapter-cloud/
├── ops-job/                         # XXL-JOB 执行器：巡检、容量计算、报表
├── ops-web/                         # 前端 React + TS（本原型）
└── deploy/                          # docker-compose / Helm Chart / SQL 初始化

# 单个业务服务内部分层（以 ops-incident 为例）
ops-incident/src/main/java/com/ops/incident/
├── IncidentApplication.java
├── controller/      # REST 接口，仅做参数校验与转换
├── service/         # 领域服务 & impl
├── domain/          # 实体 Entity / 值对象 / 领域事件
├── mapper/          # MyBatis-Plus Mapper
├── convert/         # MapStruct DTO <-> Entity
├── listener/        # MQ 消费：告警接入、故障事件
├── adapter/         # 调用外部工具（通过 ops-adapter SPI）
└── config/`;

const flows = [
  { t: '客户维度隔离', d: '网关从 Token/请求头解析 customerId 写入 CustomerContext，Feign 拦截器透传；MyBatis-Plus 租户插件自动追加 customer_id 条件，实现"以客户为载体"的数据隔离与权限控制。' },
  { t: '告警 → 故障 → 复盘', d: 'adapter 接收 Prometheus/Zabbix Webhook → 投递 MQ topic ops.alert.raw → ops-incident 去重收敛入库 → P1/P2 升级故障单 → 故障关闭产生 PostmortemEvent → ops-optimize 更新健康度。' },
  { t: '变更审批发布', d: 'ops-change 创建发布单 → ops-workflow (Flowable) 审批 → 通过后调用 adapter-jenkins/ArgoCD 执行流水线 → 状态回调更新 → 失败自动回滚并通知。' },
  { t: '资源交付闭环', d: 'ops-itsm 资源申请 → 审批 → adapter-cloud 编排创建 → 交付完成发布 AssetCreatedEvent → ops-cmdb 自动纳管并下发采集 Agent。' },
  { t: '巡检调度', d: 'XXL-JOB 按 cron 触发 → ops-maintenance 下发 Ansible 剧本 → 结果解析生成巡检报告 → 异常项可一键创建 itsm_request。' },
];

const stack = [
  ['基础框架', 'JDK 17 · Spring Boot 3.2 · Spring Cloud 2023.0 · Spring Cloud Alibaba 2023.0.1'],
  ['注册 / 配置', 'Nacos 2.3（命名空间区分 dev/test/prod）'],
  ['网关 / 容错', 'Spring Cloud Gateway · Sentinel · OpenFeign · LoadBalancer'],
  ['安全', 'Spring Authorization Server · OAuth2 + JWT · RBAC + 客户数据权限'],
  ['数据', 'MySQL 8 · MyBatis-Plus · ShardingSphere（告警/指标按月分表）· Redis 7'],
  ['消息 / 搜索', 'RocketMQ 5 · Elasticsearch 8（告警、日志检索）'],
  ['时序指标', 'Prometheus + VictoriaMetrics（长期存储）'],
  ['流程 / 调度', 'Flowable 7 · XXL-JOB 2.4'],
  ['可观测', 'SkyWalking 9 · ELK · Grafana'],
  ['部署', 'Docker · Kubernetes · Helm · GitLab CI / ArgoCD'],
];

export default function Architecture() {
  const [tab, setTab] = useState<'layer' | 'svc' | 'tree' | 'flow'>('layer');
  const tabs = [
    { k: 'layer', l: '分层架构' }, { k: 'svc', l: '微服务清单' }, { k: 'tree', l: '工程目录' }, { k: 'flow', l: '关键链路' },
  ] as const;
  return (
    <div>
      <PageHeader eyebrow="技术架构" title="Spring Cloud 整体开发框架" desc="前后端分离 + 微服务架构，按板块拆分领域服务，以客户为维度实现数据隔离与工具整合。" />
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist">
        {tabs.map((t) => (
          <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)}
            className={cn('h-9 rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', tab === t.k ? 'border-charcoal bg-charcoal text-white' : 'border-border bg-card hover:bg-muted')}>{t.l}</button>
        ))}
      </div>

      {tab === 'layer' && (
        <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
          <div className="space-y-2">
            {layers.map((l, i) => (
              <div key={l.name} className={cn('grid gap-3 rounded-2xl p-4 md:grid-cols-[120px_1fr]', i === 2 ? 'bg-charcoal text-white shadow-md' : 'border border-border/70 bg-card shadow-sm')}>
                <p className={cn('text-sm font-semibold', i === 2 && 'text-primary')}>{l.name}</p>
                <div className="flex flex-wrap gap-2">
                  {l.items.map((it) => <span key={it} className={cn('rounded-lg px-3 py-1.5 text-xs', i === 2 ? 'bg-white/10' : 'bg-muted')}>{it}</span>)}
                </div>
              </div>
            ))}
          </div>
          <Panel title="技术选型">
            <dl className="space-y-3 text-sm">
              {stack.map(([k, v]) => <div key={k}><dt className="eyebrow">{k}</dt><dd className="mt-0.5">{v}</dd></div>)}
            </dl>
          </Panel>
        </div>
      )}

      {tab === 'svc' && (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead><tr className="border-b border-border text-left">{['服务', '端口', '职责', '核心表', '核心接口'].map((h) => <th key={h} className="eyebrow px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s.svc} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-3 font-mono text-xs font-bold">{s.svc}</td>
                    <td className="px-3 py-3 font-mono text-xs">{s.port}</td>
                    <td className="px-3 py-3">{s.owner}</td>
                    <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{s.tables}</td>
                    <td className="px-3 py-3 font-mono text-xs">{s.apis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">接口约定：RESTful + 统一返回 {'{ code, msg, data, traceId }'}；分页参数 pageNum/pageSize；所有业务接口需携带 Authorization 与 X-Customer-Id。</p>
        </Panel>
      )}

      {tab === 'tree' && (
        <Panel title="Maven 多模块工程结构" extra={<Button size="sm" variant="outline" onClick={() => { navigator.clipboard?.writeText(tree); toast.success('目录结构已复制'); }}><Copy className="mr-1 h-3.5 w-3.5" />复制</Button>}>
          <pre className="overflow-x-auto rounded-xl bg-charcoal p-5 font-mono text-xs leading-relaxed text-white/90">{tree}</pre>
        </Panel>
      )}

      {tab === 'flow' && (
        <div className="grid gap-4 md:grid-cols-2">
          {flows.map((f, i) => (
            <Panel key={f.t}>
              <div className="flex items-center gap-2"><StatusBadge value={`链路 ${i + 1}`} tone="dark" /><h3 className="font-semibold">{f.t}</h3></div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.d}</p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
