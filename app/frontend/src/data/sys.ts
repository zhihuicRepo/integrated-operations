import type { Account, AuditLog, DataScope, Department, DutyConfig, OpsState, Region, Role, RoleName } from '@/lib/types';
import { navGroups } from '@/components/ops/nav';

export const allPaths = navGroups.flatMap((g) => g.items.map((i) => i.path));
const g = (key: string) => navGroups.find((x) => x.key === key)?.items.map((i) => i.path) ?? [];

const roleDefs: [RoleName, string, DataScope, string[]][] = [
  ['L1运维工程师', '一线值守：告警受理、巡检执行、服务请求处理', '全部客户', ['/', '/workbench/duty', ...g('maintenance'), '/incident/alerts', '/incident/recovery', '/incident/emergency', ...g('service'), '/devops/observability']],
  ['L2运维工程师', '二线专家：变更实施、故障根因分析、容灾切换与优化', '全部客户', ['/', '/workbench/duty', '/workbench/rd', ...g('maintenance'), ...g('change'), ...g('incident'), ...g('service'), ...g('optimize'), '/devops/observability', '/architecture']],
  ['交付Leader', '负责客户项目交付、资源交付与变更质量', '指定客户', ['/', '/workbench/ld', '/workbench/rd', '/maintenance/inspection', ...g('change'), '/incident/analysis', ...g('service'), '/optimize/capacity', '/optimize/health', ...g('devops'), '/system/export']],
  ['区域PM', '负责区域内客户关系、SLA 与服务质量', '负责区域客户', ['/', '/workbench/pm', '/maintenance/screen', '/incident/alerts', '/incident/analysis', '/service/requests', '/service/delivery', ...g('optimize'), '/system/export']],
  ['客户', '客户方接口人：提交服务请求、查看服务质量', '指定客户', ['/', '/maintenance/screen', '/service/requests', '/optimize/health', '/optimize/analytics']],
  ['项目开发', '产研人员：制品构建、测试发布与可观测排障', '指定客户', ['/', '/workbench/rd', '/change/deploy', ...g('devops'), '/incident/analysis', '/architecture']],
  ['管理员', '平台管理员：系统配置、账号权限与审计', '全部客户', allPaths],
];

export const roleNames = roleDefs.map((r) => r[0]);
export const regions: Region[] = ['华东', '华南', '西南'];

export const DEFAULT_DUTY: DutyConfig = {
  slots: [
    { name: '白班', start: '08:00', end: '20:00' },
    { name: '夜班', start: '20:00', end: '08:00' },
  ],
  primaryPool: ['张伟', '李娜', '王磊', '赵敏'],
  backupPool: ['孙浩', '周婷', '吴昊', '郑洁'],
  rotation: '按班轮换',
  startDate: '2026-11-23',
  autoAssignAlerts: true,
  offDutyNoTickets: true,
  handoverRequired: true,
  escalateMinutes: 15,
};

export function buildSys(): Pick<OpsState, 'departments' | 'accounts' | 'roles' | 'auditLogs' | 'exportsHistory' | 'govTasks' | 'dutyConfig' | 'dutyOverrides'> {
  const roles: Role[] = roleDefs.map(([name, desc, dataScope, permissions], i) => ({ id: `R${i + 1}`, name, desc, dataScope, permissions: Array.from(new Set([...permissions, '/agent'])) }));
  const departments: Department[] = [
    { id: 'D1', name: '运维服务中心', parentId: null, leader: '周建国', desc: '负责全部客户的运维服务交付' },
    { id: 'D2', name: '一线运维组', parentId: 'D1', leader: '张伟', desc: '7×24 值班值守、告警受理' },
    { id: 'D3', name: '二线运维组', parentId: 'D1', leader: '孙浩', desc: '变更实施、疑难故障处理' },
    { id: 'D4', name: '交付管理部', parentId: 'D1', leader: '陈刚', desc: '客户项目交付与质量管理' },
    { id: 'D5', name: '区域服务部', parentId: 'D1', leader: '黄磊', desc: '区域客户关系与 SLA 管理' },
    { id: 'D7', name: '平台管理组', parentId: 'D1', leader: '系统管理员', desc: '平台配置、权限与审计' },
    { id: 'D6', name: '产研中心', parentId: null, leader: '马超', desc: '客户应用研发与制品交付' },
    { id: 'D8', name: '客户单位', parentId: null, leader: '—', desc: '客户方接口人账号' },
  ];
  const defs: [string, string, string, number, Region[], string[]][] = [
    ['张伟', 'zhangwei', 'D2', 0, [], []], ['李娜', 'lina', 'D2', 0, [], []], ['王磊', 'wanglei', 'D2', 0, [], []], ['赵敏', 'zhaomin', 'D2', 0, [], []],
    ['孙浩', 'sunhao', 'D3', 1, [], []], ['周婷', 'zhouting', 'D3', 1, [], []], ['吴昊', 'wuhao', 'D3', 1, [], []], ['郑洁', 'zhengjie', 'D3', 1, [], []],
    ['陈刚', 'chengang', 'D4', 2, [], ['c1', 'c2']], ['林芳', 'linfang', 'D4', 2, [], ['c3']],
    ['黄磊', 'huanglei', 'D5', 3, ['华东'], []], ['何静', 'hejing', 'D5', 3, ['华南', '西南'], []],
    ['王立新', 'c1_wanglx', 'D8', 4, [], ['c1']], ['陈思远', 'c2_chensy', 'D8', 4, [], ['c2']], ['刘佳', 'c3_liujia', 'D8', 4, [], ['c3']],
    ['马超', 'machao', 'D6', 5, [], ['c1', 'c2']], ['冯悦', 'fengyue', 'D6', 5, [], ['c3']],
    ['系统管理员', 'admin', 'D7', 6, [], []],
  ];
  const appsOf: Record<string, string[]> = {
    machao: ['核心账务', '网上银行', '支付网关', '运单中心', '路径规划'],
    fengyue: ['HIS 门诊', '电子病历', '影像 PACS', '预约挂号'],
  };
  const accounts: Account[] = defs.map(([name, username, deptId, r, regs, cids], i) => ({
    id: `U${String(i + 1).padStart(2, '0')}`, name, username, deptId, roleId: roles[r].id,
    phone: `13${(i * 37 + 10) % 90 + 10}-${String(1000 + i * 271).slice(0, 4)}-${String(2000 + i * 613).slice(0, 4)}`,
    regions: regs, customerIds: cids, apps: appsOf[username] ?? [], status: '启用', lastLogin: `2026-11-${String(26 - (i % 5)).padStart(2, '0')} 0${(i % 9) + 1}:2${i % 10}`,
  }));
  const samples: [string, string, string, string, string, string, AuditLog['result']][] = [
    ['系统管理员', '管理员', '账号管理', '新增', '冯悦', '—', '成功'],
    ['系统管理员', '管理员', '角色管理', '修改权限', '项目开发', '—', '成功'],
    ['孙浩', 'L2运维工程师', '部署发布', '状态变更为「成功」', '支付网关', '华东城商行', '成功'],
    ['张伟', 'L1运维工程师', '监控告警', '认领', '核心账务 接口错误率 > 5%', '华东城商行', '成功'],
    ['陈刚', '交付Leader', '资源交付', '状态变更为「资源编排」', '核心账务 扩容', '华东城商行', '成功'],
    ['马超', '项目开发', '制品包测试发布', '运行流水线', 'bank-portal-service', '华东城商行', '失败'],
    ['何静', '区域PM', '批量导出', '导出', '服务请求、告警（CSV）', '远航物流', '成功'],
    ['周婷', 'L2运维工程师', '配置变更', '状态变更为「已生效」', 'Nginx 超时 proxy_read_timeout', '远航物流', '成功'],
    ['王立新', '客户', '用户服务请求', '新增', '开通 MySQL-渠道库 只读账号', '华东城商行', '成功'],
    ['未知用户', '—', '登录', '登录失败（密码错误 3 次）', 'admin', '—', '失败'],
    ['李娜', 'L1运维工程师', '日常巡检', '执行巡检', '每日主机健康巡检', '康宁医疗', '成功'],
    ['系统管理员', '管理员', '值班排班', '更新排班规则配置', '轮换方式：按班轮换', '—', '成功'],
  ];
  const auditLogs: AuditLog[] = samples.map(([user, role, module, action, target, customer, result], i) => ({
    id: `LOG-seed-${i}`, time: `2026-11-${String(26 - Math.floor(i / 3)).padStart(2, '0')} ${String(18 - i).padStart(2, '0')}:${String(10 + i * 4).padStart(2, '0')}`,
    user, role, module, action, target, customer, ip: `10.1.${8 + (i % 3)}.${20 + i}`, result,
  }));
  return { roles, departments, accounts, auditLogs, exportsHistory: [], govTasks: [], dutyConfig: DEFAULT_DUTY, dutyOverrides: {} };
}

export const RD_PATH = '/workbench/rd';
export const RD_ROLES: RoleName[] = ['L2运维工程师', '交付Leader', '项目开发', '管理员'];
