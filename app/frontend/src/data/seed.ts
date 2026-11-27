import type { Artifact, CollectionKey, Customer, OpsState, StageStatus } from '@/lib/types';
import { STAGES, logsFor } from '@/lib/pipeline';
import { buildSys } from '@/data/sys';

export const customers: Customer[] = [
  { id: 'c1', name: '华东城市商业银行', short: '华东城商行', region: '华东', industry: '金融', tier: '白金', contact: '王立新', phone: '138-0011-2233', slaTarget: 99.99, contractEnd: '2027-12-31' },
  { id: 'c2', name: '远航物流集团', short: '远航物流', region: '华南', industry: '物流', tier: '金牌', contact: '陈思远', phone: '139-2233-4455', slaTarget: 99.95, contractEnd: '2027-06-30' },
  { id: 'c3', name: '康宁医疗健康', short: '康宁医疗', region: '西南', industry: '医疗', tier: '标准', contact: '刘佳', phone: '137-6677-8899', slaTarget: 99.9, contractEnd: '2027-03-31' },
];

interface Profile {
  prefix: string;
  apps: string[];
  dbs: string[];
  mws: string[];
}

const profiles: Record<string, Profile> = {
  c1: { prefix: 'bank', apps: ['核心账务', '网上银行', '支付网关', '信贷审批'], dbs: ['Oracle-核心库', 'MySQL-渠道库'], mws: ['Kafka-交易总线', 'Redis-会话集群'] },
  c2: { prefix: 'logi', apps: ['运单中心', '路径规划', '仓储管理', '司机App后端'], dbs: ['PostgreSQL-运单库', 'MySQL-仓储库'], mws: ['RocketMQ-调度总线', 'Elasticsearch-轨迹'] },
  c3: { prefix: 'med', apps: ['HIS 门诊', '电子病历', '影像 PACS', '预约挂号'], dbs: ['SQLServer-HIS库', 'MySQL-预约库'], mws: ['RabbitMQ-消息', 'Redis-缓存'] },
};

const people = ['张伟', '李娜', '王磊', '赵敏', '孙浩', '周婷', '吴昊', '郑洁'];
const pick = <T,>(arr: T[], i: number): T => arr[i % arr.length];
const day = (offset: number, time = '09:30') => {
  const d = new Date('2026-11-26T00:00:00');
  d.setDate(d.getDate() + offset);
  return `${d.toISOString().slice(0, 10)} ${time}`;
};

function seedCustomer(c: Customer, ci: number): Pick<OpsState, CollectionKey> {
  const p = profiles[c.id];
  const id = (k: string, i: number) => `${k}-${c.id}-${i + 1}`;
  const ip = (i: number) => `10.${ci + 10}.${Math.floor(i / 8) + 1}.${(i * 7) % 250 + 3}`;
  const assets = [
    ...Array.from({ length: 6 }, (_, i) => ({ name: `${p.prefix}-app-${String(i + 1).padStart(2, '0')}`, type: '主机' as const, method: 'Agent' as const })),
    ...p.dbs.map((n) => ({ name: n, type: '数据库' as const, method: 'Exporter' as const })),
    ...p.mws.map((n) => ({ name: n, type: '中间件' as const, method: 'JMX' as const })),
    ...p.apps.map((n) => ({ name: n, type: '应用' as const, method: 'API' as const })),
    { name: `${p.prefix}-core-sw01`, type: '网络设备' as const, method: 'SNMP' as const },
    { name: `${p.prefix}-k8s-prod`, type: '容器集群' as const, method: 'Exporter' as const },
  ].map((a, i) => ({
    ...a,
    id: id('AS', i),
    customerId: c.id,
    ip: ip(i),
    env: (i % 5 === 4 ? '测试' : i % 4 === 3 ? '预发' : '生产') as '生产' | '预发' | '测试',
    status: (i === 3 + ci ? '离线' : i === 10 ? '接入中' : '在线') as '在线' | '离线' | '接入中',
    onboardedAt: day(-120 + i * 6).slice(0, 10),
  }));

  return {
    assets,
    inspections: [
      { name: '每日主机健康巡检', template: 'Linux 基础巡检 v3', scope: '全部主机（6台）', cron: '每天 08:00', findings: ['app-03 磁盘 /data 使用率 87%', 'app-05 NTP 偏移 1.2s'] },
      { name: '数据库专项巡检', template: '数据库巡检 v2', scope: p.dbs.join('、'), cron: '每天 07:30', findings: [`${p.dbs[0]} 表空间使用率 82%`] },
      { name: '中间件周巡检', template: '中间件巡检 v1', scope: p.mws.join('、'), cron: '每周一 09:00', findings: [] },
      { name: '应用可用性拨测', template: 'HTTP 拨测模板', scope: p.apps.join('、'), cron: '每 4 小时', findings: [`${p.apps[2]} 首页响应 1.8s 超阈值`] },
    ].map((t, i) => ({
      ...t,
      id: id('INS', i),
      customerId: c.id,
      status: (i === 2 ? '待执行' : '已完成') as '待执行' | '已完成',
      lastRun: day(-i, '08:00'),
      pass: 42 - i * 6,
      warn: t.findings.length,
      fail: i === 0 ? 1 : 0,
    })),
    deployments: p.apps.map((app, i) => ({
      id: id('REL', i),
      customerId: c.id,
      app,
      version: `v${3 + ci}.${i + 2}.${(i * 3) % 7}`,
      env: (i === 3 ? '预发' : '生产') as '生产' | '预发',
      strategy: (['灰度', '滚动', '蓝绿', '滚动'] as const)[i],
      applicant: pick(people, i + ci),
      status: (['待审批', '发布中', '成功', '待发布'] as const)[i],
      stage: [0, 2, 4, 1][i],
      createdAt: day(-i, '14:20'),
    })),
    configChanges: [
      { item: 'JVM 堆内存 -Xmx', target: p.apps[0], before: '-Xmx4g', after: '-Xmx8g', reason: '大促期间 Full GC 频繁' },
      { item: '连接池 maxActive', target: p.dbs[1], before: 'maxActive=200', after: 'maxActive=400', reason: '高峰期连接数打满' },
      { item: 'Nginx 超时 proxy_read_timeout', target: `${p.prefix}-gw`, before: 'proxy_read_timeout 30s', after: 'proxy_read_timeout 60s', reason: '批量报表接口超时' },
    ].map((x, i) => ({
      ...x,
      id: id('CFG', i),
      customerId: c.id,
      applicant: pick(people, i + 2),
      status: (['待审批', '已通过', '已生效'] as const)[i],
      createdAt: day(-i * 2, '10:15'),
    })),
    baselines: [
      { rule: '口令最短长度 ≥ 12 位', category: '账号口令', risk: '高' },
      { rule: '禁止 root 远程 SSH 登录', category: '访问控制', risk: '高' },
      { rule: '审计日志保留 ≥ 180 天', category: '日志审计', risk: '中' },
      { rule: '关闭不必要的 telnet 服务', category: '服务配置', risk: '中' },
      { rule: 'net.ipv4.tcp_syncookies = 1', category: '内核参数', risk: '低' },
    ].map((b, i) => ({
      ...b,
      category: b.category as '账号口令',
      risk: b.risk as '高',
      id: id('BL', i),
      customerId: c.id,
      asset: assets[i].name,
      status: (['待整改', '整改中', '已整改', '待整改', '已豁免'] as const)[i],
      owner: pick(people, i + ci),
    })),
    patches: [
      { code: 'CVE-2026-31337', name: 'OpenSSH 远程代码执行漏洞修复', severity: '紧急', os: 'CentOS 7 / RHEL 8' },
      { code: 'KB5043076', name: 'Windows Server 累积安全更新', severity: '重要', os: 'Windows Server 2019' },
      { code: 'CVE-2026-22841', name: 'glibc 缓冲区溢出修复', severity: '重要', os: 'Kylin V10' },
      { code: 'OPT-2026-11', name: '内核稳定性优化补丁', severity: '一般', os: 'CentOS 7' },
    ].map((x, i) => ({
      ...x,
      severity: x.severity as '紧急',
      id: id('PT', i),
      customerId: c.id,
      total: 6 + i * 2,
      installed: [2, 8, 0, 4][i],
      status: (['安装中', '已完成', '待评估', '已排期'] as const)[i],
      window: day(i + 1, '01:00'),
    })),
    alerts: [
      { title: `${p.apps[0]} 接口错误率 > 5%`, level: 'P1', source: 'APM', asset: p.apps[0] },
      { title: `${p.dbs[0]} 慢 SQL 数量激增`, level: 'P2', source: '数据库监控', asset: p.dbs[0] },
      { title: `${p.prefix}-app-03 磁盘使用率 87%`, level: 'P3', source: 'Prometheus', asset: `${p.prefix}-app-03` },
      { title: `${p.mws[0]} 消费堆积 12万条`, level: 'P2', source: '中间件监控', asset: p.mws[0] },
      { title: `${p.prefix}-core-sw01 端口 Gi0/12 down`, level: 'P3', source: 'SNMP Trap', asset: `${p.prefix}-core-sw01` },
      { title: `${p.apps[2]} 拨测响应 1.8s`, level: 'P4', source: '拨测', asset: p.apps[2] },
      { title: `${p.prefix}-k8s-prod Pod 重启频繁`, level: 'P2', source: 'Kubernetes', asset: `${p.prefix}-k8s-prod` },
    ].map((a, i) => ({
      ...a,
      level: a.level as 'P1',
      id: id('ALM', i),
      customerId: c.id,
      status: (['处理中', '未处理', '已认领', '未处理', '已恢复', '未处理', '已恢复'] as const)[i],
      owner: i % 2 === 0 ? pick(people, i + ci) : '',
      time: day(0, `${String(10 - i).padStart(2, '0')}:${String(10 + i * 7).padStart(2, '0')}`),
      count: [23, 8, 3, 15, 1, 6, 11][i],
    })),
    incidents: [
      {
        title: `${p.apps[0]} 交易成功率下降`, level: 'P1', status: '处理中', impact: '约 12% 交易失败，影响全部线上用户',
        steps: [
          { name: '确认影响范围并通知客户', done: true },
          { name: '切流至备用集群', done: true },
          { name: '回滚最近一次发布', done: false },
          { name: '验证业务指标恢复', done: false },
        ],
      },
      {
        title: `${p.dbs[1]} 主从延迟过高`, level: 'P2', status: '已恢复', impact: '报表查询数据延迟 15 分钟',
        steps: [
          { name: '定位大事务', done: true },
          { name: 'Kill 阻塞会话', done: true },
          { name: '观察复制延迟回落', done: true },
        ],
      },
    ].map((x, i) => ({ ...x, level: x.level as 'P1', status: x.status as '处理中', id: id('INC', i), customerId: c.id, owner: pick(people, ci + i), startedAt: day(-i, '09:42') })),
    plans: [
      { name: '核心业务中断应急预案', scenario: `${p.apps[0]} 全面不可用`, level: 'P1' },
      { name: '数据库故障应急预案', scenario: `${p.dbs[0]} 主库宕机`, level: 'P1' },
      { name: '网络中断应急预案', scenario: '机房出口链路中断', level: 'P2' },
      { name: '勒索病毒应急预案', scenario: '终端/服务器遭遇勒索加密', level: 'P1' },
    ].map((x, i) => ({
      ...x,
      level: x.level as 'P1',
      id: id('PLAN', i),
      customerId: c.id,
      owner: pick(people, i + 1),
      lastDrill: day(-30 * (i + 1)).slice(0, 10),
      active: false,
      timeline: [],
    })),
    drSystems: [
      { name: p.apps[0], mode: '同城双活', rpo: '0', rto: '≤ 5 分钟', syncLag: 0 },
      { name: p.apps[1], mode: '异地主备', rpo: '≤ 30 秒', rto: '≤ 30 分钟', syncLag: 12 },
      { name: p.dbs[0], mode: '两地三中心', rpo: '≤ 1 秒', rto: '≤ 15 分钟', syncLag: 1 },
    ].map((x, i) => ({
      ...x,
      mode: x.mode as '同城双活',
      id: id('DR', i),
      customerId: c.id,
      primary: '主中心 · 上海 A 区',
      standby: i === 1 ? '灾备中心 · 合肥' : '同城中心 · 上海 B 区',
      active: 'primary' as const,
      lastDrill: day(-45 * (i + 1)).slice(0, 10),
    })),
    postmortems: [
      { title: `${p.apps[1]} 发布后登录失败`, level: 'P2', category: '变更引发', rootCause: '新版本 Session 序列化方式变更，与旧节点不兼容；灰度阶段未覆盖登录链路。', mttr: 38 },
      { title: `${p.prefix}-app-02 磁盘损坏`, level: 'P3', category: '硬件故障', rootCause: 'RAID 卡电池老化导致写缓存失效，阵列降级后磁盘坏道扩散。', mttr: 125 },
      { title: `${p.mws[0]} 消息堆积`, level: 'P2', category: '容量不足', rootCause: '月末结算流量为平日 3.4 倍，消费者实例未提前扩容。', mttr: 52 },
    ].map((x, i) => ({
      ...x,
      level: x.level as 'P2',
      category: x.category as '变更引发',
      id: id('PM', i),
      customerId: c.id,
      date: day(-10 * (i + 1)).slice(0, 10),
      actions: [
        { text: '补充自动化回归用例', done: i > 0 },
        { text: '完善监控阈值与告警', done: true },
        { text: '更新应急预案', done: false },
      ],
    })),
    requests: [
      { title: `开通 ${p.dbs[1]} 只读账号`, type: '账号权限', priority: '中' },
      { title: `${p.apps[3]} 页面打不开`, type: '故障报修', priority: '紧急' },
      { title: '开放办公网到测试环境 8080 端口', type: '网络策略', priority: '高' },
      { title: '导出上月订单明细数据', type: '数据操作', priority: '低' },
      { title: '咨询日志保留策略', type: '咨询', priority: '低' },
    ].map((x, i) => ({
      ...x,
      type: x.type as '账号权限',
      priority: x.priority as '中',
      id: id('SR', i),
      customerId: c.id,
      requester: `${c.contact.slice(0, 1)}${pick(['工', '经理', '主管'], i)}`,
      assignee: i === 0 ? '' : pick(people, i + ci),
      status: (['待受理', '处理中', '待确认', '已关闭', '处理中'] as const)[i],
      slaHours: [8, 2, 4, 24, 24][i],
      createdAt: day(-i, '11:05'),
    })),
    deliveries: [
      { resource: '云主机', spec: '8C16G / 200G SSD', qty: 4, project: `${p.apps[0]} 扩容` },
      { resource: '数据库实例', spec: 'MySQL 8.0 高可用 16C64G', qty: 1, project: `${p.apps[3]} 新建` },
      { resource: '容器命名空间', spec: 'CPU 32核 / 内存 128G 配额', qty: 1, project: '研发测试环境' },
    ].map((x, i) => ({
      ...x,
      resource: x.resource as '云主机',
      id: id('RD', i),
      customerId: c.id,
      applicant: pick(people, i + 3),
      status: (['资源编排', '待审批', '已交付'] as const)[i],
      createdAt: day(-i * 2, '15:40'),
    })),
    artifacts: p.apps.slice(0, 3).map((app, i): Artifact => {
      const module = `${p.prefix}-${['core', 'portal', 'gateway'][i]}-service`;
      const base = {
        module,
        repo: `https://git.ops.local/${p.prefix}/${module}.git`,
        branch: i === 2 ? 'feature/perf-tuning' : `release/${3 + ci}.${i + 2}`,
        commit: ((ci + 1) * 7919 * (i + 3)).toString(16).padStart(7, 'a').slice(0, 7),
        version: `${3 + ci}.${i + 2}.${i}`,
        chartVersion: `${1 + ci}.${i + 4}.${i}`,
        tests: { total: 128 + i * 16, pass: 128 + i * 16, fail: 0 },
        vulns: { high: i === 1 ? 2 : 0, medium: 3 + i, low: 9 + i },
      };
      const reached = [8, 6, 0][i];
      const stages = STAGES.map((name, k) => {
        const failed = i === 1 && k === 6;
        const ran = k < reached || failed;
        return { name, status: (k < reached ? '成功' : failed ? '失败' : '等待') as StageStatus, duration: ran ? 12 + k * 9 : 0, logs: ran ? logsFor(k, { ...base, gate: 0 }) : [] };
      });
      return {
        ...base, id: id('ART', i), customerId: c.id, app, chartTag: i === 0 ? 'tested' : '',
        status: (['成功', '失败', '未开始'] as const)[i], stages, triggeredBy: ['马超', '冯悦', '马超'][i], createdAt: day(-i, '16:30'),
      };
    }),
  };
}

export function buildSeed(): OpsState {
  const parts = customers.map(seedCustomer);
  const merge = <K extends CollectionKey>(k: K) => parts.flatMap((x) => x[k] as unknown[]) as unknown as OpsState[K];
  return {
    customers,
    assets: merge('assets'),
    inspections: merge('inspections'),
    deployments: merge('deployments'),
    configChanges: merge('configChanges'),
    baselines: merge('baselines'),
    patches: merge('patches'),
    alerts: merge('alerts'),
    incidents: merge('incidents'),
    plans: merge('plans'),
    drSystems: merge('drSystems'),
    postmortems: merge('postmortems'),
    requests: merge('requests'),
    deliveries: merge('deliveries'),
    artifacts: merge('artifacts'),
    ...buildSys(),
  };
}

export function seriesFor(customerId: string, base: number, len = 14, amp = 12) {
  const seed = customerId.charCodeAt(1);
  return Array.from({ length: len }, (_, i) => ({
    label: `${11 + Math.floor((i + 13) / 30)}-${String(((i + 13) % 30) + 1).padStart(2, '0')}`,
    value: Math.round(base + Math.sin((i + seed) / 2) * amp + i * 0.8),
  }));
}
