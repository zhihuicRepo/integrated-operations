import {
  Activity, AlertTriangle, Bot, FlaskConical, BarChart3, Boxes, Briefcase, CalendarClock, ClipboardCheck, Code2, Cpu, Database, Download, FileCog, FolderTree,
  GitBranch, Gauge, Headphones, HeartPulse, KeyRound, LayoutDashboard, LifeBuoy, Map, Monitor, Network, Package, PlugZap, Rocket,
  ScrollText, Settings, ShieldAlert, ShieldCheck, Siren, Telescope, Undo2, UserCog, Users, Workflow, Wrench, Layers,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}
export interface NavGroup {
  key: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    key: 'workbench', label: '工作台', icon: LayoutDashboard, items: [
      { path: '/agent', label: '运维 Agent', icon: Bot },
      { path: '/', label: '客户工作台', icon: LayoutDashboard },
      { path: '/workbench/duty', label: '值班工作台', icon: Headphones },
      { path: '/workbench/pm', label: '区域PM工作台', icon: Map },
      { path: '/workbench/ld', label: '交付LD工作台', icon: Briefcase },
      { path: '/workbench/rd', label: '产研工作台', icon: FlaskConical },
    ],
  },
  {
    key: 'maintenance', label: '日常维护', icon: Wrench, items: [
      { path: '/maintenance/inspection', label: '日常巡检', icon: ClipboardCheck },
      { path: '/maintenance/screen', label: '大屏展示', icon: Monitor },
      { path: '/maintenance/onboarding', label: '监控对象接入', icon: PlugZap },
    ],
  },
  {
    key: 'change', label: '变更发布', icon: GitBranch, items: [
      { path: '/change/deploy', label: '部署发布', icon: Rocket },
      { path: '/change/config', label: '配置变更', icon: FileCog },
      { path: '/change/baseline', label: '基线整改', icon: ShieldCheck },
      { path: '/change/patch', label: '补丁管理', icon: Package },
    ],
  },
  {
    key: 'incident', label: '故障应急', icon: Siren, items: [
      { path: '/incident/alerts', label: '监控告警', icon: AlertTriangle },
      { path: '/incident/recovery', label: '故障恢复', icon: Undo2 },
      { path: '/incident/emergency', label: '应急响应', icon: ShieldAlert },
      { path: '/incident/dr', label: '容灾切换', icon: Network },
      { path: '/incident/analysis', label: '故障分析', icon: Activity },
    ],
  },
  {
    key: 'service', label: '服务响应', icon: LifeBuoy, items: [
      { path: '/service/requests', label: '用户服务请求', icon: Users },
      { path: '/service/delivery', label: '资源交付', icon: Boxes },
      { path: '/service/duty', label: '值班排班', icon: CalendarClock },
    ],
  },
  {
    key: 'optimize', label: '优化提升', icon: Gauge, items: [
      { path: '/optimize/capacity', label: '容量管理', icon: Cpu },
      { path: '/optimize/health', label: '系统健康度画像', icon: HeartPulse },
      { path: '/optimize/analytics', label: '数据分析', icon: BarChart3 },
    ],
  },
  {
    key: 'devops', label: '产研平台', icon: Code2, items: [
      { path: '/devops/artifacts', label: '制品包测试发布', icon: Workflow },
      { path: '/devops/observability', label: '可观测中心', icon: Telescope },
    ],
  },
  {
    key: 'system', label: '系统管理', icon: Settings, items: [
      { path: '/system/dept', label: '部门管理', icon: FolderTree },
      { path: '/system/roles', label: '角色管理', icon: KeyRound },
      { path: '/system/accounts', label: '账号管理', icon: UserCog },
      { path: '/system/audit', label: '日志审计', icon: ScrollText },
      { path: '/system/export', label: '批量导出', icon: Download },
    ],
  },
  { key: 'arch', label: '技术架构', icon: Layers, items: [{ path: '/architecture', label: 'Spring Cloud 架构', icon: Database }] },
];

export const navItemOf = (path: string) =>
  navGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label }))).find((i) => i.path === path);
