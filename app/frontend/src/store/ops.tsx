import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildSeed } from '@/data/seed';
import { RD_PATH, RD_ROLES } from '@/data/sys';
import type { Account, Alert, AuditLog, CollectionKey, Customer, DutyConfig, DutyOverride, OpsState, Role, SysKey } from '@/lib/types';

const STORAGE_KEY = 'ops-platform-state-v2';
const CUSTOMER_KEY = 'ops-platform-customer';
const ACCOUNT_KEY = 'ops-platform-account';
const MIGRATION_KEY = 'ops-platform-mig-rd';

type Item<K extends keyof OpsState> = OpsState[K] extends (infer T)[] ? T : never;
type UpdateOpts = { silent?: boolean; action?: string };
interface Actor { user: string; role: string }

// eslint-disable-next-line react-refresh/only-export-components
export const moduleOf: Record<CollectionKey | SysKey, string> = {
  assets: '监控对象接入', inspections: '日常巡检', deployments: '部署发布', configChanges: '配置变更', baselines: '基线整改', patches: '补丁管理',
  alerts: '监控告警', incidents: '故障恢复', plans: '应急响应', drSystems: '容灾切换', postmortems: '故障分析', requests: '用户服务请求',
  deliveries: '资源交付', artifacts: '制品包测试发布', departments: '部门管理', accounts: '账号管理', roles: '角色管理', auditLogs: '日志审计', exportsHistory: '批量导出', govTasks: '产研治理',
};

const labelOf = (x: unknown) => {
  const o = x as Record<string, unknown>;
  return String(o.title ?? o.name ?? o.app ?? o.item ?? o.rule ?? o.code ?? o.project ?? o.module ?? o.id ?? '');
};

interface OpsContextValue {
  state: OpsState;
  customer: Customer;
  visibleCustomers: Customer[];
  setCustomerId: (id: string) => void;
  account: Account;
  role: Role;
  setAccountId: (id: string) => void;
  can: (path: string) => boolean;
  list: <K extends CollectionKey>(key: K) => Item<K>[];
  listAll: <K extends CollectionKey>(key: K) => Item<K>[];
  add: <K extends CollectionKey>(key: K, item: Omit<Item<K>, 'id' | 'customerId'>) => void;
  update: <K extends CollectionKey>(key: K, id: string, patch: Partial<Item<K>>, opts?: UpdateOpts) => void;
  remove: <K extends CollectionKey>(key: K, id: string) => void;
  sysAdd: <K extends SysKey>(key: K, item: Omit<Item<K>, 'id'>) => void;
  sysUpdate: <K extends SysKey>(key: K, id: string, patch: Partial<Item<K>>, action?: string) => void;
  sysRemove: <K extends SysKey>(key: K, id: string) => void;
  setDutyConfig: (cfg: DutyConfig) => void;
  setOverride: (key: string, ov: DutyOverride | null) => void;
  log: (module: string, action: string, target: string, customerId?: string) => void;
  customerName: (id: string) => string;
  syncFromBackend: (payload: { alerts?: Alert[]; customers?: Customer[] }) => void;
  reset: () => void;
}

const OpsContext = createContext<OpsContextValue | null>(null);

function load(): OpsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const seed = buildSeed();
      const merged = { ...seed, ...(JSON.parse(raw) as Partial<OpsState>) } as OpsState;
      merged.accounts = merged.accounts.map((a) => (a.apps ? a : { ...a, apps: seed.accounts.find((x) => x.id === a.id)?.apps ?? [] }));
      if (!localStorage.getItem(MIGRATION_KEY)) {
        merged.roles = merged.roles.map((r) => (RD_ROLES.includes(r.name) && !r.permissions.includes(RD_PATH) ? { ...r, permissions: [...r.permissions, RD_PATH] } : r));
        localStorage.setItem(MIGRATION_KEY, '1');
      }
      return merged;
    }
  } catch {
    /* fall back to seed */
  }
  return buildSeed();
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function mkLog(s: OpsState, a: Actor, module: string, action: string, target: string, customerId?: string, result: AuditLog['result'] = '成功'): AuditLog {
  return {
    id: uid('LOG'), time: nowStr(), user: a.user, role: a.role, module, action, target,
    customer: customerId ? s.customers.find((c) => c.id === customerId)?.short ?? '—' : '—', ip: '10.1.8.23', result,
  };
}
const withLog = (s: OpsState, l: AuditLog) => [l, ...s.auditLogs].slice(0, 500);

export function OpsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OpsState>(load);
  const [customerId, setCustomerIdState] = useState(() => localStorage.getItem(CUSTOMER_KEY) || 'c1');
  const [accountId, setAccountIdState] = useState(() => localStorage.getItem(ACCOUNT_KEY) || 'U18');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const account = state.accounts.find((a) => a.id === accountId) ?? state.accounts.find((a) => a.username === 'admin') ?? state.accounts[0];
  const role = state.roles.find((r) => r.id === account.roleId) ?? state.roles[state.roles.length - 1];
  const actor = useRef<Actor>({ user: account.name, role: role.name });
  useEffect(() => { actor.current = { user: account.name, role: role.name }; }, [account.name, role.name]);

  const visibleCustomers = useMemo(() => {
    const all = state.customers;
    const v = role.dataScope === '全部客户' ? all
      : role.dataScope === '负责区域客户' ? all.filter((c) => account.regions.includes(c.region))
        : all.filter((c) => account.customerIds.includes(c.id));
    return v.length ? v : all.slice(0, 1);
  }, [state.customers, role.dataScope, account.regions, account.customerIds]);

  const customer = visibleCustomers.find((c) => c.id === customerId) ?? visibleCustomers[0];
  const visibleIds = useMemo(() => new Set(visibleCustomers.map((c) => c.id)), [visibleCustomers]);

  const setCustomerId = useCallback((id: string) => {
    localStorage.setItem(CUSTOMER_KEY, id);
    setCustomerIdState(id);
  }, []);

  const setAccountId = useCallback((id: string) => {
    localStorage.setItem(ACCOUNT_KEY, id);
    setAccountIdState(id);
    setState((s) => {
      const a = s.accounts.find((x) => x.id === id);
      if (!a) return s;
      const r = s.roles.find((x) => x.id === a.roleId);
      const who = { user: a.name, role: r?.name ?? '—' };
      return { ...s, accounts: s.accounts.map((x) => (x.id === id ? { ...x, lastLogin: nowStr() } : x)), auditLogs: withLog(s, mkLog(s, who, '登录', '切换登录身份', `${a.name}（${who.role}）`)) };
    });
  }, []);

  const can = useCallback((path: string) => role.permissions.includes(path), [role.permissions]);

  const list = useCallback(
    <K extends CollectionKey>(key: K) => (state[key] as Item<K>[]).filter((x) => (x as { customerId: string }).customerId === customer.id),
    [state, customer.id],
  );
  const listAll = useCallback(
    <K extends CollectionKey>(key: K) => (state[key] as Item<K>[]).filter((x) => visibleIds.has((x as { customerId: string }).customerId)),
    [state, visibleIds],
  );

  const add = useCallback(<K extends CollectionKey>(key: K, item: Omit<Item<K>, 'id' | 'customerId'>) => {
    const full = { ...item, id: uid(key.slice(0, 3).toUpperCase()), customerId: customer.id };
    setState((s) => ({ ...s, [key]: [full, ...(s[key] as Item<K>[])], auditLogs: withLog(s, mkLog(s, actor.current, moduleOf[key], '新增', labelOf(full), customer.id)) }) as OpsState);
  }, [customer.id]);

  const update = useCallback(<K extends CollectionKey>(key: K, id: string, patch: Partial<Item<K>>, opts?: UpdateOpts) => {
    setState((s) => {
      const arr = s[key] as Item<K>[];
      const cur = arr.find((x) => (x as { id: string }).id === id);
      if (!cur) return s;
      const next = { ...s, [key]: arr.map((x) => ((x as { id: string }).id === id ? { ...(x as object), ...(patch as object) } : x)) } as OpsState;
      const st = (patch as { status?: string }).status;
      const action = opts?.silent ? '' : opts?.action ?? (st ? `状态变更为「${st}」` : '');
      if (action) next.auditLogs = withLog(s, mkLog(s, actor.current, moduleOf[key], action, labelOf(cur), (cur as { customerId: string }).customerId));
      return next;
    });
  }, []);

  const remove = useCallback(<K extends CollectionKey>(key: K, id: string) => {
    setState((s) => {
      const arr = s[key] as Item<K>[];
      const cur = arr.find((x) => (x as { id: string }).id === id);
      return { ...s, [key]: arr.filter((x) => (x as { id: string }).id !== id), auditLogs: withLog(s, mkLog(s, actor.current, moduleOf[key], '删除', labelOf(cur), (cur as { customerId?: string })?.customerId)) } as OpsState;
    });
  }, []);

  const sysAdd = useCallback(<K extends SysKey>(key: K, item: Omit<Item<K>, 'id'>) => {
    const full = { ...item, id: uid(key.slice(0, 2).toUpperCase()) };
    setState((s) => {
      const next = { ...s, [key]: [full, ...(s[key] as Item<K>[])] } as OpsState;
      if (key !== 'auditLogs') next.auditLogs = withLog(next, mkLog(s, actor.current, moduleOf[key], key === 'exportsHistory' ? '导出' : '新增', labelOf(full)));
      return next;
    });
  }, []);

  const sysUpdate = useCallback(<K extends SysKey>(key: K, id: string, patch: Partial<Item<K>>, action = '修改') => {
    setState((s) => {
      const arr = s[key] as Item<K>[];
      const cur = arr.find((x) => (x as { id: string }).id === id);
      if (!cur) return s;
      return { ...s, [key]: arr.map((x) => ((x as { id: string }).id === id ? { ...(x as object), ...(patch as object) } : x)), auditLogs: withLog(s, mkLog(s, actor.current, moduleOf[key], action, labelOf(cur))) } as OpsState;
    });
  }, []);

  const sysRemove = useCallback(<K extends SysKey>(key: K, id: string) => {
    setState((s) => {
      const arr = s[key] as Item<K>[];
      const cur = arr.find((x) => (x as { id: string }).id === id);
      return { ...s, [key]: arr.filter((x) => (x as { id: string }).id !== id), auditLogs: withLog(s, mkLog(s, actor.current, moduleOf[key], '删除', labelOf(cur))) } as OpsState;
    });
  }, []);

  const setDutyConfig = useCallback((cfg: DutyConfig) => {
    setState((s) => ({ ...s, dutyConfig: cfg, auditLogs: withLog(s, mkLog(s, actor.current, '值班排班', '更新排班规则配置', `${cfg.rotation} · ${cfg.slots.map((x) => x.name).join('/')}`)) }));
  }, []);

  const setOverride = useCallback((key: string, ov: DutyOverride | null) => {
    setState((s) => {
      const map = { ...s.dutyOverrides };
      if (ov) map[key] = { ...map[key], ...ov };
      else delete map[key];
      const action = !ov ? '恢复按规则排班' : ov.handover !== undefined && !ov.primary && !ov.backup ? '填写交接记录' : '调整班次';
      return { ...s, dutyOverrides: map, auditLogs: withLog(s, mkLog(s, actor.current, '值班排班', action, key.replace('|', ' '))) };
    });
  }, []);

  const log = useCallback((module: string, action: string, target: string, cid?: string) => {
    setState((s) => ({ ...s, auditLogs: withLog(s, mkLog(s, actor.current, module, action, target, cid)) }));
  }, []);

  const customerName = useCallback((id: string) => state.customers.find((c) => c.id === id)?.short ?? id, [state.customers]);

  /** 将后端持久化的告警/客户数据覆盖本地演示数据，保证界面与数据库一致。 */
  const syncFromBackend = useCallback((payload: { alerts?: Alert[]; customers?: Customer[] }) => {
    setState((s) => ({
      ...s,
      alerts: payload.alerts?.length ? payload.alerts : s.alerts,
      customers: payload.customers?.length ? payload.customers : s.customers,
    }));
  }, []);

  const reset = useCallback(() => setState(buildSeed()), []);

  const value = useMemo(
    () => ({ state, customer, visibleCustomers, setCustomerId, account, role, setAccountId, can, list, listAll, add, update, remove, sysAdd, sysUpdate, sysRemove, setDutyConfig, setOverride, log, customerName, syncFromBackend, reset }),
    [state, customer, visibleCustomers, setCustomerId, account, role, setAccountId, can, list, listAll, add, update, remove, sysAdd, sysUpdate, sysRemove, setDutyConfig, setOverride, log, customerName, syncFromBackend, reset],
  );
  return <OpsContext.Provider value={value}>{children}</OpsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOps() {
  const ctx = useContext(OpsContext);
  if (!ctx) throw new Error('useOps must be used within OpsProvider');
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// eslint-disable-next-line react-refresh/only-export-components
export function customerHealth(s: OpsState, cid: string) {
  const open = s.alerts.filter((a) => a.customerId === cid && a.status !== '已恢复');
  return Math.max(60, 100 - open.reduce((n, a) => n + ({ P1: 8, P2: 4, P3: 2, P4: 1 }[a.level]), 0));
}

// eslint-disable-next-line react-refresh/only-export-components
export const isEngineer = (s: OpsState, a: Account) => {
  const r = s.roles.find((x) => x.id === a.roleId)?.name;
  return r === 'L1运维工程师' || r === 'L2运维工程师';
};
