export type Level = 'P1' | 'P2' | 'P3' | 'P4';

export type Region = '华东' | '华南' | '西南';

export interface Customer {
  id: string;
  name: string;
  region: Region;
  short: string;
  industry: string;
  tier: '白金' | '金牌' | '标准';
  contact: string;
  phone: string;
  slaTarget: number;
  contractEnd: string;
}

export interface Asset {
  id: string;
  customerId: string;
  name: string;
  type: '主机' | '数据库' | '中间件' | '应用' | '网络设备' | '容器集群';
  ip: string;
  env: '生产' | '预发' | '测试';
  method: 'Agent' | 'SNMP' | 'JMX' | 'Exporter' | 'API';
  status: '在线' | '离线' | '接入中';
  onboardedAt: string;
}

export interface InspectionTask {
  id: string;
  customerId: string;
  name: string;
  template: string;
  scope: string;
  cron: string;
  status: '待执行' | '执行中' | '已完成';
  lastRun: string;
  pass: number;
  warn: number;
  fail: number;
  findings: string[];
}

export type DeployStatus = '待审批' | '待发布' | '发布中' | '成功' | '失败' | '已回滚';
export interface Deployment {
  id: string;
  customerId: string;
  app: string;
  version: string;
  env: '生产' | '预发' | '测试';
  strategy: '滚动' | '蓝绿' | '灰度';
  applicant: string;
  status: DeployStatus;
  stage: number;
  createdAt: string;
}

export type ApprovalStatus = '待审批' | '已通过' | '已驳回' | '已生效';
export interface ConfigChange {
  id: string;
  customerId: string;
  item: string;
  target: string;
  before: string;
  after: string;
  reason: string;
  applicant: string;
  status: ApprovalStatus;
  createdAt: string;
}

export interface BaselineItem {
  id: string;
  customerId: string;
  rule: string;
  category: '账号口令' | '访问控制' | '日志审计' | '服务配置' | '内核参数';
  asset: string;
  risk: '高' | '中' | '低';
  status: '待整改' | '整改中' | '已整改' | '已豁免';
  owner: string;
}

export interface Patch {
  id: string;
  customerId: string;
  code: string;
  name: string;
  severity: '紧急' | '重要' | '一般';
  os: string;
  total: number;
  installed: number;
  status: '待评估' | '已排期' | '安装中' | '已完成';
  window: string;
}

export interface Alert {
  id: string;
  customerId: string;
  title: string;
  level: Level;
  source: string;
  asset: string;
  status: '未处理' | '已认领' | '处理中' | '已恢复';
  owner: string;
  time: string;
  count: number;
}

export interface RecoveryStep {
  name: string;
  done: boolean;
}
export interface Incident {
  id: string;
  customerId: string;
  title: string;
  level: Level;
  status: '处理中' | '已恢复' | '已关闭';
  owner: string;
  startedAt: string;
  impact: string;
  steps: RecoveryStep[];
}

export interface TimelineEvent {
  time: string;
  text: string;
}
export interface EmergencyPlan {
  id: string;
  customerId: string;
  name: string;
  scenario: string;
  level: Level;
  owner: string;
  lastDrill: string;
  active: boolean;
  timeline: TimelineEvent[];
}

export interface DRSystem {
  id: string;
  customerId: string;
  name: string;
  primary: string;
  standby: string;
  mode: '同城双活' | '异地主备' | '两地三中心';
  rpo: string;
  rto: string;
  active: 'primary' | 'standby';
  syncLag: number;
  lastDrill: string;
}

export interface Postmortem {
  id: string;
  customerId: string;
  title: string;
  level: Level;
  category: '变更引发' | '硬件故障' | '容量不足' | '软件缺陷' | '外部依赖';
  rootCause: string;
  mttr: number;
  actions: { text: string; done: boolean }[];
  date: string;
}

export interface ServiceRequest {
  id: string;
  customerId: string;
  title: string;
  type: '账号权限' | '故障报修' | '咨询' | '数据操作' | '网络策略';
  priority: '紧急' | '高' | '中' | '低';
  requester: string;
  assignee: string;
  status: '待受理' | '处理中' | '待确认' | '已关闭';
  slaHours: number;
  createdAt: string;
}

export interface ResourceDelivery {
  id: string;
  customerId: string;
  resource: '云主机' | '数据库实例' | '存储卷' | '负载均衡' | '容器命名空间';
  spec: string;
  qty: number;
  project: string;
  applicant: string;
  status: '待审批' | '资源编排' | '交付中' | '已交付';
  createdAt: string;
}

export type StageStatus = '等待' | '运行中' | '成功' | '失败';
export interface PipelineStage {
  name: string;
  status: StageStatus;
  duration: number;
  logs: string[];
}
export interface Artifact {
  id: string;
  customerId: string;
  app: string;
  module: string;
  repo: string;
  branch: string;
  commit: string;
  version: string;
  chartVersion: string;
  chartTag: string;
  status: '未开始' | '运行中' | '成功' | '失败';
  stages: PipelineStage[];
  triggeredBy: string;
  createdAt: string;
  tests: { total: number; pass: number; fail: number };
  vulns: { high: number; medium: number; low: number };
}

export type RoleName = 'L1运维工程师' | 'L2运维工程师' | '交付Leader' | '区域PM' | '客户' | '项目开发' | '管理员';
export type DataScope = '全部客户' | '负责区域客户' | '指定客户';
export interface Role {
  id: string;
  name: RoleName;
  desc: string;
  dataScope: DataScope;
  permissions: string[];
}
export interface Department {
  id: string;
  name: string;
  parentId: string | null;
  leader: string;
  desc: string;
}
export interface Account {
  id: string;
  name: string;
  username: string;
  deptId: string;
  roleId: string;
  phone: string;
  regions: Region[];
  customerIds: string[];
  apps?: string[];
  status: '启用' | '停用';
  lastLogin: string;
}
export interface AuditLog {
  id: string;
  time: string;
  user: string;
  role: string;
  module: string;
  action: string;
  target: string;
  customer: string;
  ip: string;
  result: '成功' | '失败';
}
export interface ExportRecord {
  id: string;
  time: string;
  user: string;
  datasets: string[];
  scope: string;
  format: string;
  rows: number;
}

export interface DutySlot {
  name: string;
  start: string;
  end: string;
}
export interface DutyConfig {
  slots: DutySlot[];
  primaryPool: string[];
  backupPool: string[];
  rotation: '按班轮换' | '按天轮换' | '按周轮换';
  startDate: string;
  autoAssignAlerts: boolean;
  offDutyNoTickets: boolean;
  handoverRequired: boolean;
  escalateMinutes: number;
}
export interface DutyOverride {
  primary?: string;
  backup?: string;
  handover?: string;
}

export interface GovTask {
  id: string;
  customerId: string;
  issueKey: string;
  app: string;
  version: string;
  issue: string;
  action: string;
  owner: string;
  due: string;
  status: '待治理' | '治理中' | '已完成';
  createdAt: string;
}

export interface OpsState {
  customers: Customer[];
  assets: Asset[];
  inspections: InspectionTask[];
  deployments: Deployment[];
  configChanges: ConfigChange[];
  baselines: BaselineItem[];
  patches: Patch[];
  alerts: Alert[];
  incidents: Incident[];
  plans: EmergencyPlan[];
  drSystems: DRSystem[];
  postmortems: Postmortem[];
  requests: ServiceRequest[];
  deliveries: ResourceDelivery[];
  artifacts: Artifact[];
  departments: Department[];
  accounts: Account[];
  roles: Role[];
  auditLogs: AuditLog[];
  exportsHistory: ExportRecord[];
  govTasks: GovTask[];
  dutyConfig: DutyConfig;
  dutyOverrides: Record<string, DutyOverride>;
}

export type CollectionKey =
  | 'assets' | 'inspections' | 'deployments' | 'configChanges' | 'baselines' | 'patches' | 'alerts'
  | 'incidents' | 'plans' | 'drSystems' | 'postmortems' | 'requests' | 'deliveries' | 'artifacts';
export type SysKey = 'departments' | 'accounts' | 'roles' | 'auditLogs' | 'exportsHistory' | 'govTasks';
