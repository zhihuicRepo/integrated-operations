import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeftRight, CheckCircle2, Circle, Plus, Siren } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, FilterChips, FormDialog, PageHeader, Panel, SearchBox, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { nowStr, useOps } from '@/store/ops';
import type { Alert, DRSystem, EmergencyPlan, Incident, Level } from '@/lib/types';
import { cn } from '@/lib/utils';
import { autoAssignee } from '@/lib/duty';

export function Alerts() {
  const { list, update, add, state, account } = useOps();
  const rows = list('alerts');
  const auto = autoAssignee(state.dutyConfig, state.dutyOverrides, new Date());
  const [level, setLevel] = useState('全部');
  const [status, setStatus] = useState('未恢复');
  const [q, setQ] = useState('');
  const shown = rows.filter((a) => (level === '全部' || a.level === level) && (status === '全部' || (status === '未恢复' ? a.status !== '已恢复' : a.status === status)) && a.title.includes(q));

  const toIncident = (a: Alert) => {
    add('incidents', { title: a.title, level: a.level, status: '处理中', owner: a.owner || '当前用户', startedAt: nowStr(), impact: `由告警 ${a.id} 升级`, steps: [{ name: '确认影响范围', done: false }, { name: '定位根因', done: false }, { name: '执行恢复操作', done: false }, { name: '验证恢复', done: false }] });
    update('alerts', a.id, { status: '处理中' });
    toast.success('已升级为故障单，可在「故障恢复」中跟进');
  };

  const cols: Column<Alert>[] = [
    { key: 'lv', title: '级别', render: (a) => <StatusBadge value={a.level} /> },
    { key: 'title', title: '告警内容', render: (a) => <div><p className="font-medium">{a.title}</p><p className="text-xs text-muted-foreground">{a.source} · {a.asset}</p></div> },
    { key: 'count', title: '收敛次数', render: (a) => <span className="font-mono">{a.count}</span> },
    { key: 'time', title: '首次触发', render: (a) => <span className="font-mono text-xs">{a.time}</span> },
    { key: 'owner', title: '处理人', render: (a) => a.owner || (a.status !== '已恢复' && auto ? <span>{auto}<span className="block text-xs text-muted-foreground">值班自动派单</span></span> : <span className="text-muted-foreground">—</span>) },
    { key: 'st', title: '状态', render: (a) => <StatusBadge value={a.status} /> },
    {
      key: 'op', title: '操作', render: (a) => (
        <div className="flex gap-1">
          {a.status === '未处理' && <Button size="sm" variant="outline" onClick={() => { update('alerts', a.id, { status: '已认领', owner: account.name }); toast.success('告警已认领'); }}>认领</Button>}
          {(a.status === '已认领' || a.status === '未处理') && (a.level === 'P1' || a.level === 'P2') && <Button size="sm" variant="ghost" onClick={() => toIncident(a)}>升级故障</Button>}
          {a.status !== '已恢复' && <Button size="sm" variant="ghost" onClick={() => { update('alerts', a.id, { status: '已恢复' }); toast.success('告警已标记恢复'); }}>恢复</Button>}
        </div>
      ),
    },
  ];
  const open = rows.filter((a) => a.status !== '已恢复');
  return (
    <div>
      <PageHeader eyebrow="故障应急" title="监控告警" desc="多源告警统一汇聚、去重收敛与分级；未认领告警按值班规则自动派给当班主值班工程师。" />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {(['P1', 'P2', 'P3', 'P4'] as Level[]).map((l) => (
          <StatCard key={l} label={`${l} 未恢复`} value={open.filter((a) => a.level === l).length} tone={l === 'P1' ? 'danger' : l === 'P2' ? 'warn' : undefined} />
        ))}
      </div>
      <Panel extra={
        <div className="flex w-full flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-3"><FilterChips options={['全部', 'P1', 'P2', 'P3', 'P4']} value={level} onChange={setLevel} /><FilterChips options={['未恢复', '未处理', '已认领', '处理中', '已恢复', '全部']} value={status} onChange={setStatus} /></div>
          <SearchBox value={q} onChange={setQ} placeholder="搜索告警" />
        </div>}>
        <DataTable columns={cols} rows={shown} empty="当前筛选下没有告警" />
      </Panel>
    </div>
  );
}

export function Recovery() {
  const { list, update, add } = useOps();
  const rows = list('incidents');
  const [creating, setCreating] = useState(false);
  const toggle = (inc: Incident, i: number) => {
    const steps = inc.steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s));
    update('incidents', inc.id, { steps });
  };
  return (
    <div>
      <PageHeader eyebrow="故障应急" title="故障恢复" desc="以故障单驱动恢复：按步骤执行处置动作，全部完成后确认恢复并进入复盘。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />登记故障</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.length === 0 && <Panel><p className="py-8 text-center text-sm text-muted-foreground">暂无故障单</p></Panel>}
        {rows.map((inc) => {
          const done = inc.steps.filter((s) => s.done).length;
          return (
            <Panel key={inc.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><StatusBadge value={inc.level} /><StatusBadge value={inc.status} /></div>
                  <h3 className="mt-2 text-lg font-semibold">{inc.title}</h3>
                  <p className="text-sm text-muted-foreground">{inc.impact}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{inc.id} · 开始 {inc.startedAt} · 负责人 {inc.owner}</p>
                </div>
                <p className="font-mono text-2xl font-bold">{done}/{inc.steps.length}</p>
              </div>
              <ul className="mt-4 space-y-2">
                {inc.steps.map((s, i) => (
                  <li key={s.name}>
                    <button type="button" disabled={inc.status !== '处理中'} onClick={() => toggle(inc, i)} className="flex w-full items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {s.done ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                      <span className={cn(s.done && 'text-muted-foreground line-through')}>{i + 1}. {s.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex gap-2">
                {inc.status === '处理中' && <Button disabled={done < inc.steps.length} onClick={() => { update('incidents', inc.id, { status: '已恢复' }); toast.success('故障已确认恢复'); }}>确认恢复</Button>}
                {inc.status === '已恢复' && <Button variant="outline" onClick={() => {
                  update('incidents', inc.id, { status: '已关闭' });
                  add('postmortems', { title: inc.title, level: inc.level, category: '软件缺陷', rootCause: '待补充：请在复盘会议后完善根因描述。', mttr: 45, actions: [{ text: '补充监控覆盖', done: false }], date: nowStr().slice(0, 10) });
                  toast.success('故障已关闭，已生成复盘报告');
                }}>关闭并生成复盘</Button>}
              </div>
            </Panel>
          );
        })}
      </div>
      <FormDialog open={creating} onOpenChange={setCreating} title="登记故障"
        fields={[
          { name: 'title', label: '故障标题' },
          { name: 'level', label: '故障级别', type: 'select', options: ['P1', 'P2', 'P3', 'P4'] },
          { name: 'impact', label: '影响范围', type: 'textarea' },
        ]}
        onSubmit={(v) => { add('incidents', { title: v.title, level: v.level as Level, status: '处理中', owner: '当前用户', startedAt: nowStr(), impact: v.impact, steps: [{ name: '确认影响范围并通知客户', done: false }, { name: '定位根因', done: false }, { name: '执行恢复操作', done: false }, { name: '验证业务恢复', done: false }] }); toast.success('故障单已创建'); }} />
    </div>
  );
}

export function Emergency() {
  const { list, update } = useOps();
  const rows = list('plans');
  const [room, setRoom] = useState<EmergencyPlan | null>(null);
  const [note, setNote] = useState('');
  const current = room ? rows.find((r) => r.id === room.id) ?? null : null;

  const activate = (p: EmergencyPlan) => {
    update('plans', p.id, { active: true, timeline: [{ time: nowStr(), text: `启动应急预案「${p.name}」，拉起应急作战室` }, { time: nowStr(), text: '已通知：值班经理、客户接口人、相关研发负责人' }] });
    setRoom(p);
    toast.error(`应急预案已启动：${p.name}`);
  };
  const log = () => {
    if (!current || !note.trim()) return;
    update('plans', current.id, { timeline: [...current.timeline, { time: nowStr(), text: note.trim() }] });
    setNote('');
  };

  return (
    <div>
      <PageHeader eyebrow="故障应急" title="应急响应" desc="预案库按客户与场景管理，一键启动后自动通知相关人员并记录作战室时间线。" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {rows.map((p) => (
          <div key={p.id} className={cn('flex flex-col rounded-2xl border p-5 shadow-sm', p.active ? 'border-charcoal bg-charcoal text-white' : 'border-border/70 bg-card')}>
            <div className="flex items-center justify-between"><StatusBadge value={p.level} />{p.active && <span className="flex items-center gap-1 text-xs text-primary"><Siren className="h-3.5 w-3.5" />响应中</span>}</div>
            <h3 className="mt-3 font-semibold">{p.name}</h3>
            <p className={cn('mt-1 flex-1 text-sm', p.active ? 'text-white/70' : 'text-muted-foreground')}>场景：{p.scenario}</p>
            <p className={cn('mt-3 text-xs', p.active ? 'text-white/60' : 'text-muted-foreground')}>负责人 {p.owner} · 最近演练 {p.lastDrill}</p>
            <div className="mt-4 flex gap-2">
              {p.active ? <Button size="sm" onClick={() => setRoom(p)}>进入作战室</Button> : <Button size="sm" variant="outline" onClick={() => activate(p)}>启动预案</Button>}
            </div>
          </div>
        ))}
      </div>
      <Dialog open={!!current} onOpenChange={(v) => !v && setRoom(null)}>
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader><DialogTitle>应急作战室 · {current?.name}</DialogTitle></DialogHeader>
          {current && (
            <div className="space-y-4">
              <ol className="max-h-72 space-y-3 overflow-y-auto border-l-2 border-border pl-4">
                {current.timeline.map((e, i) => (
                  <li key={i} className="relative text-sm">
                    <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-charcoal" />
                    <p className="font-mono text-xs text-muted-foreground">{e.time}</p><p>{e.text}</p>
                  </li>
                ))}
              </ol>
              <div className="flex gap-2">
                <Input aria-label="记录处置进展" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && log()} placeholder="记录处置进展，回车提交" className="rounded-xl" />
                <Button onClick={log}>记录</Button>
              </div>
              <Button variant="outline" className="w-full" onClick={() => { update('plans', current.id, { active: false, timeline: [...current.timeline, { time: nowStr(), text: '应急响应结束' }] }); setRoom(null); toast.success('应急响应已结束'); }}>结束应急响应</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function DisasterRecovery() {
  const { list, update } = useOps();
  const rows = list('drSystems');
  const [confirm, setConfirm] = useState<DRSystem | null>(null);
  const [switching, setSwitching] = useState<string | null>(null);
  const doSwitch = (d: DRSystem, drill: boolean) => {
    setConfirm(null);
    setSwitching(d.id);
    setTimeout(() => {
      update('drSystems', d.id, { active: drill ? d.active : d.active === 'primary' ? 'standby' : 'primary', lastDrill: drill ? nowStr().slice(0, 10) : d.lastDrill });
      setSwitching(null);
      toast.success(drill ? `${d.name} 切换演练完成，实际 RTO 3 分 42 秒` : `${d.name} 已切换至${d.active === 'primary' ? '备中心' : '主中心'}`);
    }, 2000);
  };
  return (
    <div>
      <PageHeader eyebrow="故障应急" title="容灾切换" desc="展示主备中心拓扑、数据同步状态与 RPO/RTO 目标，支持切换演练与真实切换。" />
      <div className="grid gap-4">
        {rows.map((d) => (
          <Panel key={d.id}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="lg:w-56">
                <p className="eyebrow">{d.mode}</p>
                <h3 className="text-lg font-semibold">{d.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">RPO {d.rpo} · RTO {d.rto}</p>
                <p className="text-xs text-muted-foreground">最近演练 {d.lastDrill}</p>
              </div>
              <div className="flex flex-1 items-center gap-3">
                {[{ k: 'primary', n: d.primary }, { k: 'standby', n: d.standby }].map((s, i) => (
                  <div key={s.k} className="contents">
                    {i === 1 && (
                      <div className="flex flex-col items-center text-xs text-muted-foreground">
                        <ArrowLeftRight className={cn('h-5 w-5', switching === d.id && 'animate-pulse text-foreground')} />
                        <span className="font-mono">延迟 {d.syncLag}s</span>
                      </div>
                    )}
                    <div className={cn('flex-1 rounded-xl border p-4', d.active === s.k ? 'border-charcoal bg-charcoal text-white' : 'border-dashed border-border')}>
                      <p className="text-xs opacity-70">{s.k === 'primary' ? '主' : '备'}</p>
                      <p className="font-medium">{s.n}</p>
                      <p className="mt-1 text-xs">{d.active === s.k ? '● 承载业务' : '○ 热备同步'}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 lg:flex-col">
                <Button variant="outline" disabled={switching === d.id} onClick={() => doSwitch(d, true)}>切换演练</Button>
                <Button disabled={switching === d.id} onClick={() => setConfirm(d)}>{switching === d.id ? '切换中…' : '执行切换'}</Button>
              </div>
            </div>
          </Panel>
        ))}
      </div>
      <Dialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>确认执行容灾切换？</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">将把「{confirm?.name}」业务流量切换至{confirm?.active === 'primary' ? confirm?.standby : confirm?.primary}，切换期间可能出现短暂中断。</p>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setConfirm(null)}>取消</Button><Button variant="destructive" onClick={() => confirm && doSwitch(confirm, false)}>确认切换</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const pieColors = ['#12120F', '#6B6A60', '#A8A79C', '#D97706', '#DC2626'];
export function Analysis() {
  const { list, update } = useOps();
  const rows = list('postmortems');
  const byCat = ['变更引发', '硬件故障', '容量不足', '软件缺陷', '外部依赖'].map((c) => ({ name: c, value: rows.filter((r) => r.category === c).length })).filter((x) => x.value);
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.mttr, 0) / rows.length) : 0;
  return (
    <div>
      <PageHeader eyebrow="故障应急" title="故障分析" desc="沉淀故障复盘报告，归类根因并跟踪改进项闭环，持续降低同类故障复发。" />
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <StatCard label="复盘报告" value={rows.length} />
        <StatCard label="平均恢复时长 MTTR" value={`${avg} min`} tone={avg > 60 ? 'warn' : 'ok'} />
        <Panel title="根因分布">
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={byCat} dataKey="value" nameKey="name" innerRadius={30} outerRadius={55}>{byCat.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}</Pie><Tooltip /></PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.map((r) => (
          <Panel key={r.id}>
            <div className="flex items-center gap-2"><StatusBadge value={r.level} /><StatusBadge value={r.category} tone="dark" /><span className="ml-auto font-mono text-xs text-muted-foreground">{r.date} · MTTR {r.mttr}min</span></div>
            <h3 className="mt-3 font-semibold">{r.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground"><span className="font-medium text-foreground">根因：</span>{r.rootCause}</p>
            <p className="eyebrow mt-4 mb-2">改进项</p>
            <ul className="space-y-1.5">
              {r.actions.map((a, i) => (
                <li key={a.text}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" className="h-4 w-4 accent-[#12120F]" checked={a.done} onChange={() => update('postmortems', r.id, { actions: r.actions.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} />
                    <span className={cn(a.done && 'text-muted-foreground line-through')}>{a.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
      <Panel title="近 6 个月故障数量趋势" className="mt-4">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={['6月', '7月', '8月', '9月', '10月', '11月'].map((m, i) => ({ m, n: [7, 5, 6, 4, 3, rows.length][i] }))}>
              <CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="m" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} allowDecimals={false} /><Tooltip />
              <Bar dataKey="n" name="故障数" fill="#12120F" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}
