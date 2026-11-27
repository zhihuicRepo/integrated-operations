import { useMemo, useState } from 'react';
import { Download, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, FilterChips, FormDialog, PageHeader, Panel, SearchBox, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { navGroups } from '@/components/ops/nav';
import { nowStr, useOps } from '@/store/ops';
import { RD_ROLES, regions } from '@/data/sys';
import { download, toCSV } from '@/lib/exporter';
import type { Account, CollectionKey, DataScope, Department, Region, Role } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Departments() {
  const { state, sysAdd, sysUpdate, sysRemove } = useOps();
  const depts = state.departments;
  const [form, setForm] = useState<Department | 'new' | null>(null);
  const count = (id: string) => state.accounts.filter((a) => a.deptId === id).length;
  const nameOf = (id: string | null) => depts.find((d) => d.id === id)?.name ?? '—';
  const roots = depts.filter((d) => !d.parentId);
  const children = (id: string) => depts.filter((d) => d.parentId === id);
  const tryRemove = (d: Department) => {
    if (children(d.id).length) return toast.error('该部门下还有子部门，无法删除');
    if (count(d.id)) return toast.error('该部门下还有账号，请先调整账号所属部门');
    sysRemove('departments', d.id);
    toast.success('部门已删除');
  };
  const cur = form && form !== 'new' ? form : null;
  const Row = ({ d, depth }: { d: Department; depth: number }) => (
    <>
      <tr className="border-b border-border/60 hover:bg-muted/60">
        <td className="px-3 py-3" style={{ paddingLeft: 12 + depth * 24 }}><span className="font-medium">{depth > 0 && '└ '}{d.name}</span></td>
        <td className="px-3 py-3">{d.leader}</td>
        <td className="px-3 py-3 font-mono">{count(d.id)}</td>
        <td className="px-3 py-3 text-muted-foreground">{d.desc}</td>
        <td className="px-3 py-3">
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" aria-label={`编辑 ${d.name}`} onClick={() => setForm(d)}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={`删除 ${d.name}`} onClick={() => tryRemove(d)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        </td>
      </tr>
      {children(d.id).map((c) => <Row key={c.id} d={c} depth={depth + 1} />)}
    </>
  );
  return (
    <div>
      <PageHeader eyebrow="系统管理" title="部门管理" desc="维护组织架构树，账号按部门归属。" actions={<Button onClick={() => setForm('new')}><Plus className="mr-1 h-4 w-4" />新增部门</Button>} />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b border-border text-left">{['部门名称', '负责人', '人数', '说明', '操作'].map((h) => <th key={h} className="eyebrow px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>{roots.map((d) => <Row key={d.id} d={d} depth={0} />)}</tbody>
          </table>
        </div>
      </Panel>
      <FormDialog open={!!form} onOpenChange={(v) => !v && setForm(null)} title={cur ? `编辑部门 · ${cur.name}` : '新增部门'} submitText="保存"
        fields={[
          { name: 'name', label: '部门名称', defaultValue: cur?.name },
          { name: 'parent', label: '上级部门', type: 'select', options: ['（无，顶级部门）', ...depts.filter((d) => d.id !== cur?.id).map((d) => d.name)], defaultValue: cur?.parentId ? nameOf(cur.parentId) : '（无，顶级部门）' },
          { name: 'leader', label: '负责人', defaultValue: cur?.leader },
          { name: 'desc', label: '说明', type: 'textarea', required: false, defaultValue: cur?.desc },
        ]}
        onSubmit={(v) => {
          const parentId = depts.find((d) => d.name === v.parent)?.id ?? null;
          if (cur) sysUpdate('departments', cur.id, { name: v.name, parentId, leader: v.leader, desc: v.desc });
          else sysAdd('departments', { name: v.name, parentId, leader: v.leader, desc: v.desc });
          toast.success('部门已保存');
        }} />
    </div>
  );
}

const scopes: DataScope[] = ['全部客户', '负责区域客户', '指定客户'];

export function Roles() {
  const { state, sysUpdate } = useOps();
  const [sel, setSel] = useState(state.roles[0].id);
  const role = state.roles.find((r) => r.id === sel) ?? state.roles[0];
  const [perm, setPerm] = useState<string[]>(role.permissions);
  const [scope, setScope] = useState<DataScope>(role.dataScope);
  const [desc, setDesc] = useState(role.desc);
  const pick = (r: Role) => { setSel(r.id); setPerm(r.permissions); setScope(r.dataScope); setDesc(r.desc); };
  const isAdmin = role.name === '管理员';
  const dirty = JSON.stringify([...perm].sort()) !== JSON.stringify([...role.permissions].sort()) || scope !== role.dataScope || desc !== role.desc;
  const toggle = (p: string) => setPerm((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]));
  const toggleGroup = (paths: string[]) => setPerm((s) => (paths.every((p) => s.includes(p)) ? s.filter((x) => !paths.includes(x)) : Array.from(new Set([...s, ...paths]))));
  const save = () => {
    if (!perm.includes('/')) { toast.error('至少需要保留「客户工作台」作为首页'); return; }
    sysUpdate('roles', role.id, { permissions: perm, dataScope: scope, desc }, '修改权限');
    toast.success(`角色「${role.name}」权限已保存`);
  };
  return (
    <div>
      <PageHeader eyebrow="系统管理" title="角色管理" desc="平台共 7 类角色。按菜单功能授权，并按数据范围控制可见客户。" />
      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <Panel title="角色列表">
          <ul className="space-y-1.5">
            {state.roles.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => pick(r)} className={cn('w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', r.id === role.id ? 'border-charcoal bg-muted' : 'border-border hover:bg-muted/60')}>
                  <div className="flex items-center justify-between"><span className="font-semibold">{r.name}</span><span className="font-mono text-xs text-muted-foreground">{state.accounts.filter((a) => a.roleId === r.id).length} 人</span></div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{r.dataScope} · {r.permissions.length} 项权限</p>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={`权限配置 · ${role.name}`} extra={<Button disabled={!dirty || isAdmin} onClick={save}>保存权限</Button>}>
          <div className="mb-5 grid gap-4 md:grid-cols-2">
            <div className="grid gap-1.5"><Label htmlFor="rdesc">角色说明</Label><Input id="rdesc" value={desc} disabled={isAdmin} onChange={(e) => setDesc(e.target.value)} className="rounded-xl" /></div>
            <div className="grid gap-1.5"><Label>数据范围</Label>{isAdmin ? <p className="text-sm">全部客户</p> : <FilterChips options={scopes} value={scope} onChange={(v) => setScope(v as DataScope)} />}</div>
          </div>
          {isAdmin && <p className="mb-4 rounded-xl bg-muted p-3 text-sm">管理员默认拥有全部菜单与数据权限，不可修改。</p>}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {navGroups.map((g) => {
              const paths = g.items.map((i) => i.path);
              const all = paths.every((p) => perm.includes(p));
              return (
                <div key={g.key} className="rounded-xl border border-border p-3">
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <Checkbox checked={all ? true : paths.some((p) => perm.includes(p)) ? 'indeterminate' : false} disabled={isAdmin} onCheckedChange={() => toggleGroup(paths)} aria-label={`全选 ${g.label}`} />{g.label}
                  </label>
                  <ul className="mt-2 space-y-1.5 pl-6">
                    {g.items.map((it) => (
                      <li key={it.path}><label className="flex items-center gap-2 text-sm"><Checkbox checked={perm.includes(it.path)} disabled={isAdmin} onCheckedChange={() => toggle(it.path)} />{it.label}</label></li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}

interface AcctForm { name: string; username: string; phone: string; deptId: string; roleId: string; regions: Region[]; customerIds: string[]; apps: string[] }

export function Accounts() {
  const { state, sysAdd, sysUpdate, sysRemove, account: me, setAccountId } = useOps();
  const [q, setQ] = useState('');
  const [roleF, setRoleF] = useState('全部');
  const [form, setForm] = useState<{ id?: string; v: AcctForm } | null>(null);
  const [err, setErr] = useState('');
  const roleOf = (id: string) => state.roles.find((r) => r.id === id);
  const deptOf = (id: string) => state.departments.find((d) => d.id === id)?.name ?? '—';
  const rows = state.accounts.filter((a) => (roleF === '全部' || roleOf(a.roleId)?.name === roleF) && (a.name.includes(q) || a.username.includes(q)));
  const fr = form ? roleOf(form.v.roleId) : undefined;

  const open = (a?: Account) => {
    setErr('');
    setForm(a ? { id: a.id, v: { name: a.name, username: a.username, phone: a.phone, deptId: a.deptId, roleId: a.roleId, regions: a.regions, customerIds: a.customerIds, apps: a.apps ?? [] } }
      : { v: { name: '', username: '', phone: '', deptId: state.departments[0].id, roleId: state.roles[0].id, regions: [], customerIds: [], apps: [] } });
  };
  const set = (patch: Partial<AcctForm>) => setForm((f) => f && { ...f, v: { ...f.v, ...patch } });
  const save = () => {
    if (!form) return;
    const v = form.v;
    if (!v.name.trim() || !v.username.trim()) return setErr('请填写姓名和登录账号');
    if (state.accounts.some((a) => a.username === v.username.trim() && a.id !== form.id)) return setErr('登录账号已存在');
    if (fr?.dataScope === '负责区域客户' && !v.regions.length) return setErr('该角色需至少指定一个负责区域');
    if (fr?.dataScope === '指定客户' && !v.customerIds.length) return setErr('该角色需至少指定一个客户');
    const data = { ...v, name: v.name.trim(), username: v.username.trim() };
    if (form.id) sysUpdate('accounts', form.id, data);
    else sysAdd('accounts', { ...data, status: '启用', lastLogin: '—' });
    setForm(null);
    toast.success('账号已保存');
  };

  const cols: Column<Account>[] = [
    { key: 'n', title: '姓名 / 账号', render: (a) => <div><p className="font-medium">{a.name}{a.id === me.id && <span className="ml-1 rounded bg-primary px-1 text-xs text-primary-foreground">当前</span>}</p><p className="font-mono text-xs text-muted-foreground">{a.username}</p></div> },
    { key: 'r', title: '角色', render: (a) => roleOf(a.roleId)?.name ?? '—' },
    { key: 'd', title: '部门', render: (a) => deptOf(a.deptId) },
    { key: 's', title: '数据范围', render: (a) => { const r = roleOf(a.roleId); return <span className="text-xs">{r?.dataScope === '负责区域客户' ? a.regions.join('、') : r?.dataScope === '指定客户' ? a.customerIds.map((c) => state.customers.find((x) => x.id === c)?.short).join('、') : '全部客户'}</span>; } },
    { key: 'l', title: '最近登录', render: (a) => <span className="font-mono text-xs">{a.lastLogin}</span> },
    { key: 'st', title: '状态', render: (a) => <StatusBadge value={a.status} tone={a.status === '启用' ? 'green' : 'gray'} /> },
    {
      key: 'op', title: '操作', render: (a) => (
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" aria-label={`编辑 ${a.name}`} onClick={() => open(a)}><Pencil className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" disabled={a.id === me.id} onClick={() => { sysUpdate('accounts', a.id, { status: a.status === '启用' ? '停用' : '启用' }, a.status === '启用' ? '停用账号' : '启用账号'); toast.success(`已${a.status === '启用' ? '停用' : '启用'}`); }}>{a.status === '启用' ? '停用' : '启用'}</Button>
          <Button size="icon" variant="ghost" aria-label={`重置 ${a.name} 密码`} title="重置密码" onClick={() => { sysUpdate('accounts', a.id, {}, '重置密码'); toast.success(`已重置 ${a.name} 的密码，临时密码已通过短信下发`); }}><KeyRound className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" disabled={a.id === me.id || a.status === '停用'} onClick={() => { setAccountId(a.id); toast.success(`已切换为 ${a.name}（${roleOf(a.roleId)?.name}）`); }}>切换身份</Button>
          <Button size="icon" variant="ghost" aria-label={`删除 ${a.name}`} disabled={a.id === me.id} onClick={() => { sysRemove('accounts', a.id); toast.success('账号已删除'); }}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <PageHeader eyebrow="系统管理" title="账号管理" desc="为账号分配角色、部门与数据范围；可切换身份体验不同角色的菜单与可见客户。" actions={<Button onClick={() => open()}><Plus className="mr-1 h-4 w-4" />新增账号</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="账号总数" value={state.accounts.length} />
        <StatCard label="启用" value={state.accounts.filter((a) => a.status === '启用').length} tone="ok" />
        <StatCard label="停用" value={state.accounts.filter((a) => a.status === '停用').length} />
        <StatCard label="角色类型" value={state.roles.length} />
      </div>
      <Panel extra={<div className="flex w-full flex-col gap-2 lg:flex-row lg:justify-between"><FilterChips options={['全部', ...state.roles.map((r) => r.name)]} value={roleF} onChange={setRoleF} /><SearchBox value={q} onChange={setQ} placeholder="搜索姓名或账号" /></div>}>
        <DataTable columns={cols} rows={rows} empty="没有匹配的账号" />
      </Panel>
      <Dialog open={!!form} onOpenChange={(v) => !v && setForm(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader><DialogTitle>{form?.id ? '编辑账号' : '新增账号'}</DialogTitle></DialogHeader>
          {form && (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5"><Label htmlFor="an">姓名</Label><Input id="an" value={form.v.name} onChange={(e) => set({ name: e.target.value })} className="rounded-xl" /></div>
                <div className="grid gap-1.5"><Label htmlFor="au">登录账号</Label><Input id="au" value={form.v.username} onChange={(e) => set({ username: e.target.value })} className="rounded-xl font-mono" /></div>
              </div>
              <div className="grid gap-1.5"><Label htmlFor="ap">手机号</Label><Input id="ap" value={form.v.phone} onChange={(e) => set({ phone: e.target.value })} className="rounded-xl font-mono" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5"><Label>角色</Label>
                  <Select value={form.v.roleId} onValueChange={(v) => set({ roleId: v })}><SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{state.roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="grid gap-1.5"><Label>部门</Label>
                  <Select value={form.v.deptId} onValueChange={(v) => set({ deptId: v })}><SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{state.departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent></Select>
                </div>
              </div>
              {fr?.dataScope === '负责区域客户' && (
                <div className="grid gap-1.5"><Label>负责区域</Label>
                  <div className="flex gap-3">{regions.map((r) => <label key={r} className="flex items-center gap-1.5 text-sm"><Checkbox checked={form.v.regions.includes(r)} onCheckedChange={() => set({ regions: form.v.regions.includes(r) ? form.v.regions.filter((x) => x !== r) : [...form.v.regions, r] })} />{r}</label>)}</div>
                </div>
              )}
              {fr?.dataScope === '指定客户' && (
                <div className="grid gap-1.5"><Label>可见客户</Label>
                  <div className="flex flex-wrap gap-3">{state.customers.map((c) => <label key={c.id} className="flex items-center gap-1.5 text-sm"><Checkbox checked={form.v.customerIds.includes(c.id)} onCheckedChange={() => set({ customerIds: form.v.customerIds.includes(c.id) ? form.v.customerIds.filter((x) => x !== c.id) : [...form.v.customerIds, c.id] })} />{c.short}</label>)}</div>
                </div>
              )}
              {fr?.dataScope === '全部客户' && <p className="text-xs text-muted-foreground">该角色可见全部客户。</p>}
              {fr && RD_ROLES.includes(fr.name) && (
                <div className="grid gap-1.5">
                  <Label>负责应用（产研工作台默认视角）</Label>
                  <div className="grid max-h-40 gap-2 overflow-y-auto rounded-xl border border-border p-3">
                    {state.customers.map((c) => (
                      <div key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className="w-16 text-xs text-muted-foreground">{c.short}</span>
                        {state.assets.filter((a) => a.customerId === c.id && a.type === '应用').map((a) => (
                          <label key={a.id} className="flex items-center gap-1.5 text-sm"><Checkbox checked={form.v.apps.includes(a.name)} onCheckedChange={() => set({ apps: form.v.apps.includes(a.name) ? form.v.apps.filter((x) => x !== a.name) : [...form.v.apps, a.name] })} />{a.name}</label>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            </div>
          )}
          <DialogFooter><Button variant="ghost" onClick={() => setForm(null)}>取消</Button><Button onClick={save}>保存</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const PAGE = 15;
export function Audit() {
  const { state, log } = useOps();
  const [q, setQ] = useState('');
  const [mod, setMod] = useState('全部模块');
  const [result, setResult] = useState('全部');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const modules = useMemo(() => ['全部模块', ...Array.from(new Set(state.auditLogs.map((l) => l.module)))], [state.auditLogs]);
  const rows = state.auditLogs.filter((l) =>
    (mod === '全部模块' || l.module === mod) && (result === '全部' || l.result === result)
    && (!from || l.time.slice(0, 10) >= from) && (!to || l.time.slice(0, 10) <= to)
    && [l.user, l.action, l.target, l.customer].some((x) => x.includes(q)));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 't', title: '时间', render: (l) => <span className="whitespace-nowrap font-mono text-xs">{l.time}</span> },
    { key: 'u', title: '操作人', render: (l) => <div><p className="font-medium">{l.user}</p><p className="text-xs text-muted-foreground">{l.role}</p></div> },
    { key: 'm', title: '模块', render: (l) => l.module },
    { key: 'a', title: '操作', render: (l) => l.action },
    { key: 'o', title: '对象', render: (l) => <span className="text-muted-foreground">{l.target}</span> },
    { key: 'c', title: '客户', render: (l) => l.customer },
    { key: 'ip', title: 'IP', render: (l) => <span className="font-mono text-xs">{l.ip}</span> },
    { key: 'r', title: '结果', render: (l) => <StatusBadge value={l.result} tone={l.result === '成功' ? 'green' : 'red'} /> },
  ];
  const exportLogs = () => {
    download(`审计日志_${nowStr().slice(0, 10)}.csv`, toCSV(rows.map((l) => ({ 时间: l.time, 操作人: l.user, 角色: l.role, 模块: l.module, 操作: l.action, 对象: l.target, 客户: l.customer, IP: l.ip, 结果: l.result }))));
    log('日志审计', '导出审计日志', `${rows.length} 条`);
    toast.success(`已导出 ${rows.length} 条审计日志`);
  };
  return (
    <div>
      <PageHeader eyebrow="系统管理" title="日志审计" desc="记录所有账号的登录与操作行为，支持按模块、结果、时间检索并导出。" actions={<Button variant="outline" onClick={exportLogs}><Download className="mr-1 h-4 w-4" />导出当前结果</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="日志总数" value={state.auditLogs.length} />
        <StatCard label="今日操作" value={state.auditLogs.filter((l) => l.time.startsWith(nowStr().slice(0, 10))).length} />
        <StatCard label="失败操作" value={state.auditLogs.filter((l) => l.result === '失败').length} tone="danger" />
        <StatCard label="涉及账号" value={new Set(state.auditLogs.map((l) => l.user)).size} />
      </div>
      <Panel extra={
        <div className="flex w-full flex-wrap items-center gap-2">
          <Select value={mod} onValueChange={(v) => { setMod(v); setPage(1); }}><SelectTrigger aria-label="模块" className="h-9 w-40 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{modules.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
          <FilterChips options={['全部', '成功', '失败']} value={result} onChange={(v) => { setResult(v); setPage(1); }} />
          <Input aria-label="开始日期" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="h-9 w-40 rounded-xl" />
          <span className="text-muted-foreground">至</span>
          <Input aria-label="结束日期" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="h-9 w-40 rounded-xl" />
          <div className="ml-auto"><SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="操作人/操作/对象" /></div>
        </div>}>
        <DataTable columns={cols} rows={rows.slice((cur - 1) * PAGE, cur * PAGE)} empty="没有匹配的日志" />
        <div className="mt-3 flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">共 {rows.length} 条 · 第 {cur}/{pages} 页</span>
          <Button size="sm" variant="outline" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>上一页</Button>
          <Button size="sm" variant="outline" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>下一页</Button>
        </div>
      </Panel>
    </div>
  );
}

const datasets: { key: CollectionKey | 'accounts' | 'auditLogs'; label: string }[] = [
  { key: 'assets', label: '监控对象' }, { key: 'inspections', label: '巡检任务' }, { key: 'deployments', label: '发布单' }, { key: 'configChanges', label: '配置变更' },
  { key: 'baselines', label: '基线整改' }, { key: 'patches', label: '补丁' }, { key: 'alerts', label: '告警' }, { key: 'incidents', label: '故障单' },
  { key: 'postmortems', label: '复盘报告' }, { key: 'requests', label: '服务请求' }, { key: 'deliveries', label: '资源交付' }, { key: 'artifacts', label: '制品流水线' },
  { key: 'accounts', label: '账号' }, { key: 'auditLogs', label: '审计日志' },
];

export function BatchExport() {
  const { state, customer, visibleCustomers, sysAdd, can } = useOps();
  const [sel, setSel] = useState<string[]>(['alerts', 'requests']);
  const [scope, setScope] = useState('当前客户');
  const [format, setFormat] = useState('CSV');
  const ids = scope === '当前客户' ? [customer.id] : visibleCustomers.map((c) => c.id);
  const sysAllowed = can('/system/accounts');
  const opts = datasets.filter((d) => sysAllowed || (d.key !== 'accounts' && d.key !== 'auditLogs'));
  const rowsOf = (k: string): Record<string, unknown>[] => {
    if (k === 'accounts') return state.accounts.map(({ id, name, username, phone, status, lastLogin, roleId }) => ({ id, name, username, phone, role: state.roles.find((r) => r.id === roleId)?.name, status, lastLogin }));
    if (k === 'auditLogs') return state.auditLogs as unknown as Record<string, unknown>[];
    return (state[k as CollectionKey] as unknown as { customerId: string }[])
      .filter((x) => ids.includes(x.customerId))
      .map((x) => {
        const { stages: _s, steps: _t, timeline: _l, ...rest } = x as unknown as Record<string, unknown>;
        return { ...rest, customerId: state.customers.find((c) => c.id === x.customerId)?.short ?? x.customerId };
      });
  };
  const counts = Object.fromEntries(opts.map((d) => [d.key, rowsOf(d.key).length]));
  const total = sel.reduce((s, k) => s + (counts[k] ?? 0), 0);
  const run = () => {
    if (!sel.length) { toast.error('请至少选择一个数据集'); return; }
    const stamp = nowStr().replace(/[-: ]/g, '').slice(0, 12);
    const names = sel.map((k) => datasets.find((d) => d.key === k)?.label ?? k);
    if (format === 'JSON') {
      download(`运维数据导出_${stamp}.json`, JSON.stringify(Object.fromEntries(sel.map((k, i) => [names[i], rowsOf(k)])), null, 2), 'application/json');
    } else {
      sel.forEach((k, i) => setTimeout(() => download(`${names[i]}_${stamp}.csv`, toCSV(rowsOf(k))), i * 250));
    }
    sysAdd('exportsHistory', { time: nowStr(), user: '', datasets: names, scope: scope === '当前客户' ? customer.short : `可见客户（${ids.length}家）`, format, rows: total });
    toast.success(`已导出 ${names.length} 个数据集，共 ${total} 条`);
  };
  return (
    <div>
      <PageHeader eyebrow="系统管理" title="批量导出" desc="勾选多个业务数据集，按客户范围一次性导出为 CSV（每个数据集一个文件）或 JSON（合并为一个文件）。" />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Panel title="选择数据集" extra={<div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setSel(opts.map((d) => d.key))}>全选</Button><Button size="sm" variant="ghost" onClick={() => setSel([])}>清空</Button></div>}>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {opts.map((d) => (
              <label key={d.key} className={cn('flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 transition-colors', sel.includes(d.key) ? 'border-charcoal bg-muted' : 'border-border hover:bg-muted/60')}>
                <span className="flex items-center gap-2 text-sm"><Checkbox checked={sel.includes(d.key)} onCheckedChange={() => setSel((s) => (s.includes(d.key) ? s.filter((x) => x !== d.key) : [...s, d.key]))} />{d.label}</span>
                <span className="font-mono text-xs text-muted-foreground">{counts[d.key]} 条</span>
              </label>
            ))}
          </div>
        </Panel>
        <Panel title="导出设置">
          <div className="grid gap-4">
            <div className="grid gap-1.5"><Label>客户范围</Label><FilterChips options={['当前客户', '全部可见客户']} value={scope} onChange={setScope} />
              <p className="text-xs text-muted-foreground">{scope === '当前客户' ? customer.name : visibleCustomers.map((c) => c.short).join('、')}（账号、审计日志不受客户范围影响）</p></div>
            <div className="grid gap-1.5"><Label>文件格式</Label><FilterChips options={['CSV', 'JSON']} value={format} onChange={setFormat} /></div>
            <div className="rounded-xl bg-muted p-3 text-sm">已选 <b>{sel.length}</b> 个数据集，共 <b className="font-mono">{total}</b> 条记录</div>
            <Button onClick={run}><Download className="mr-1 h-4 w-4" />开始导出</Button>
          </div>
        </Panel>
      </div>
      <Panel title="导出记录" className="mt-4">
        <DataTable rows={state.exportsHistory} empty="暂无导出记录"
          columns={[
            { key: 't', title: '时间', render: (r) => <span className="font-mono text-xs">{r.time}</span> },
            { key: 'd', title: '数据集', render: (r) => r.datasets.join('、') },
            { key: 's', title: '范围', render: (r) => r.scope },
            { key: 'f', title: '格式', render: (r) => r.format },
            { key: 'n', title: '记录数', render: (r) => <span className="font-mono">{r.rows}</span> },
          ]} />
      </Panel>
    </div>
  );
}

