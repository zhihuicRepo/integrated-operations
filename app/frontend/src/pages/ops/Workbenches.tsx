import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable, FilterChips, PageHeader, Panel, Progress2, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { customerHealth, isEngineer, useOps } from '@/store/ops';
import { nextShiftOf, onDutyAt, parseTime, shiftEnd } from '@/lib/duty';
import type { Alert } from '@/lib/types';
import { cn } from '@/lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');
const localInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function DutyWorkbench() {
  const { state, account, update, setOverride, customerName } = useOps();
  const cfg = state.dutyConfig;
  const ov = state.dutyOverrides;
  const engineers = useMemo(() => state.accounts.filter((a) => a.status === '启用' && isEngineer(state, a)).map((a) => a.name), [state]);
  const [viewer, setViewer] = useState(() => (isEngineer(state, account) ? account.name : ''));
  const [sim, setSim] = useState('');
  const [tick, setTick] = useState(0);
  const [handover, setHandover] = useState('');
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { if (isEngineer(state, account)) setViewer(account.name); }, [account, state]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => (sim ? new Date(sim) : new Date()), [sim, tick]);
  const cur = onDutyAt(cfg, ov, now);
  const who = viewer || cur?.primary || '';
  const post = cur?.primary === who ? '主值班' : cur?.backup === who ? '备岗' : '';
  const onDuty = Boolean(post);
  const open = state.alerts.filter((a) => a.status !== '已恢复');
  const queue = onDuty
    ? open.filter((a) => a.owner === who || (!a.owner && (cfg.autoAssignAlerts || post === '主值班')))
    : cfg.offDutyNoTickets ? [] : open.filter((a) => a.owner === who);
  const next = !onDuty && who ? nextShiftOf(cfg, ov, who, now) : null;
  const overdue = (a: Alert) => a.status === '未处理' && (now.getTime() - parseTime(a.time).getTime()) / 60000 > cfg.escalateMinutes;
  const leftH = cur ? Math.max(0, (shiftEnd(cur).getTime() - now.getTime()) / 3600000) : 0;

  const cols: Column<Alert>[] = [
    { key: 'c', title: '客户', render: (a) => <span className="whitespace-nowrap font-medium">{customerName(a.customerId)}</span> },
    { key: 'lv', title: '级别', render: (a) => <StatusBadge value={a.level} /> },
    { key: 't', title: '告警', render: (a) => <div><p className="font-medium">{a.title}</p><p className="text-xs text-muted-foreground">{a.source} · {a.asset}</p></div> },
    { key: 'time', title: '触发时间', render: (a) => <div className="font-mono text-xs">{a.time}{overdue(a) && <p className="font-sans text-red-600">超时未认领</p>}</div> },
    { key: 'o', title: '派单', render: (a) => (a.owner ? a.owner : <span className="text-xs text-muted-foreground">值班自动派单</span>) },
    { key: 's', title: '状态', render: (a) => <StatusBadge value={a.status} /> },
    {
      key: 'op', title: '操作', render: (a) => (
        <div className="flex gap-1">
          {a.status === '未处理' && <Button size="sm" variant="outline" onClick={() => { update('alerts', a.id, { status: '已认领', owner: who }); toast.success('已认领'); }}>认领</Button>}
          {a.status === '已认领' && <Button size="sm" variant="outline" onClick={() => update('alerts', a.id, { status: '处理中', owner: who })}>开始处理</Button>}
          <Button size="sm" variant="ghost" onClick={() => { update('alerts', a.id, { status: '已恢复', owner: a.owner || who }); toast.success('告警已恢复'); }}>恢复</Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader eyebrow="工作台" title="值班工作台" desc="值班期间工程师默认接收所有客户的监控告警工单；非值班时段默认没有工单。"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={who} onValueChange={setViewer}>
              <SelectTrigger aria-label="查看视角" className="h-9 w-40 rounded-xl"><SelectValue placeholder="选择工程师" /></SelectTrigger>
              <SelectContent>{engineers.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
            </Select>
            <Input aria-label="模拟时间" type="datetime-local" value={sim || localInput(now)} onChange={(e) => setSim(e.target.value)} className="h-9 w-52 rounded-xl font-mono text-xs" />
            {sim && <Button size="sm" variant="ghost" onClick={() => setSim('')}>恢复实时</Button>}
          </div>
        } />

      <section className={cn('mb-6 grid gap-4 rounded-2xl p-6 shadow-md md:grid-cols-[1.4fr_1fr]', onDuty ? 'bg-charcoal text-white' : 'border border-border bg-card')}>
        <div>
          <p className={cn('text-xs uppercase tracking-[0.1em]', onDuty ? 'text-white/60' : 'text-muted-foreground')}>{who || '未选择工程师'} · {sim ? '模拟时间' : '实时'} {localInput(now).replace('T', ' ')}</p>
          {onDuty && cur ? (
            <>
              <p className="mt-2 text-3xl font-bold">值班中 · {post}</p>
              <p className="mt-1 text-sm text-white/70">{cur.slot.name} {cur.slot.start}-{cur.slot.end}，搭档 {post === '主值班' ? cur.backup : cur.primary}，距交班 {leftH.toFixed(1)} 小时</p>
              <p className="mt-3 inline-flex rounded-lg bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">当前接收全部 {new Set(queue.map((a) => a.customerId)).size} 家客户的告警工单</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-3xl font-bold">非值班时段</p>
              <p className="mt-1 text-sm text-muted-foreground">{cfg.offDutyNoTickets ? '按排班规则，非值班期间默认不分配工单。' : '非值班期间仅保留个人已认领的工单。'}</p>
              <p className="mt-3 flex items-center gap-1.5 text-sm"><Clock className="h-4 w-4" />下一班次：{next ? `${next.date} ${next.slot.name} ${next.slot.start}（${next.primary === who ? '主值班' : '备岗'}）` : '未来 14 天无排班'}</p>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { l: '我的工单', v: queue.length },
            { l: 'P1 告警', v: queue.filter((a) => a.level === 'P1').length },
            { l: '超时未认领', v: queue.filter(overdue).length },
            { l: '当班主值班', v: cur?.primary ?? '—' },
          ].map((k) => (
            <div key={k.l} className={cn('rounded-xl p-3', onDuty ? 'bg-white/[0.06]' : 'bg-muted')}>
              <p className={cn('text-xs uppercase tracking-[0.08em]', onDuty ? 'text-white/60' : 'text-muted-foreground')}>{k.l}</p>
              <p className="mt-1 font-mono text-2xl font-bold">{k.v}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={`我的告警工单（${queue.length}）`} className="xl:col-span-2">
          <DataTable columns={cols} rows={queue} empty={onDuty ? '当前没有待处理的告警工单' : '非值班时段，默认没有工单'} />
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="派单规则">
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between gap-2"><span>值班期间接收所有客户告警</span><StatusBadge value={cfg.autoAssignAlerts ? '已开启' : '已关闭'} tone={cfg.autoAssignAlerts ? 'green' : 'gray'} /></li>
              <li className="flex items-center justify-between gap-2"><span>非值班期间默认无工单</span><StatusBadge value={cfg.offDutyNoTickets ? '已开启' : '已关闭'} tone={cfg.offDutyNoTickets ? 'green' : 'gray'} /></li>
              <li className="flex items-center justify-between gap-2"><span>超时升级</span><span className="font-mono text-xs">{cfg.escalateMinutes} 分钟</span></li>
            </ul>
            <Link to="/service/duty" className="mt-3 inline-flex items-center gap-1 text-sm font-medium hover:underline">调整排班与规则 <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Panel>
          {onDuty && cur && (
            <Panel title="交接班">
              {cur.handover && <p className="mb-2 rounded-xl bg-muted p-3 text-sm">{cur.handover}</p>}
              <Textarea aria-label="交接内容" value={handover} onChange={(e) => setHandover(e.target.value)} placeholder="记录未结事项、需下一班关注的告警与变更…" className="min-h-24 rounded-xl" />
              <Button className="mt-2 w-full" disabled={!handover.trim()} onClick={() => { setOverride(cur.key, { handover: handover.trim() }); setHandover(''); toast.success('交接记录已提交'); }}>提交交接记录</Button>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

export function PMWorkbench() {
  const { state, visibleCustomers, setCustomerId, account, role } = useOps();
  const navigate = useNavigate();
  const regions = Array.from(new Set(visibleCustomers.map((c) => c.region)));
  const [region, setRegion] = useState('全部');
  const rows = visibleCustomers.filter((c) => region === '全部' || c.region === region).map((c) => {
    const alerts = state.alerts.filter((a) => a.customerId === c.id && a.status !== '已恢复');
    const reqs = state.requests.filter((r) => r.customerId === c.id && r.status !== '已关闭');
    const p1 = alerts.filter((a) => a.level === 'P1').length;
    const days = Math.round((new Date(c.contractEnd).getTime() - Date.now()) / 86400000);
    return {
      id: c.id, c, health: customerHealth(state, c.id), alerts: alerts.length, p1, reqs: reqs.length,
      urgent: reqs.filter((r) => r.priority === '紧急').length,
      incidents: state.incidents.filter((i) => i.customerId === c.id && i.status === '处理中').length,
      sla: +(c.slaTarget + 0.005 - p1 * 0.012).toFixed(3), days,
    };
  });
  const risks = rows.flatMap((r) => [
    ...(r.incidents ? [{ k: `${r.id}-i`, c: r.c.short, t: `${r.incidents} 起故障处理中`, tone: 'red' as const }] : []),
    ...(r.sla < r.c.slaTarget ? [{ k: `${r.id}-s`, c: r.c.short, t: `SLA ${r.sla}% 低于目标 ${r.c.slaTarget}%`, tone: 'red' as const }] : []),
    ...(r.urgent ? [{ k: `${r.id}-u`, c: r.c.short, t: `${r.urgent} 个紧急服务请求未关闭`, tone: 'amber' as const }] : []),
    ...(r.days < 240 ? [{ k: `${r.id}-d`, c: r.c.short, t: `合同 ${r.days} 天后到期，需启动续约`, tone: 'blue' as const }] : []),
  ]);
  const enter = (id: string) => { setCustomerId(id); navigate('/'); };
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 'n', title: '客户', render: (r) => <div><p className="font-medium">{r.c.name}</p><p className="text-xs text-muted-foreground">{r.c.region} · {r.c.industry} · {r.c.tier}</p></div> },
    { key: 'h', title: '健康度', render: (r) => <div className="w-24"><span className="font-mono font-bold">{r.health}</span><Progress2 value={r.health} tone={r.health >= 85 ? 'ok' : r.health >= 70 ? 'warn' : 'danger'} /></div> },
    { key: 's', title: 'SLA 实际/目标', render: (r) => <span className={cn('font-mono text-xs', r.sla < r.c.slaTarget && 'text-red-600')}>{r.sla}% / {r.c.slaTarget}%</span> },
    { key: 'a', title: '未恢复告警', render: (r) => <span className="font-mono">{r.alerts}{r.p1 > 0 && <span className="ml-1 text-red-600">（P1×{r.p1}）</span>}</span> },
    { key: 'r', title: '进行中工单', render: (r) => <span className="font-mono">{r.reqs}</span> },
    { key: 'd', title: '合同到期', render: (r) => <span className="font-mono text-xs">{r.c.contractEnd}</span> },
    { key: 'op', title: '操作', render: (r) => <Button size="sm" variant="outline" onClick={() => enter(r.id)}>进入客户</Button> },
  ];
  return (
    <div>
      <PageHeader eyebrow="工作台" title="区域PM工作台"
        desc={`${account.name}（${role.name}）· 负责区域：${role.dataScope === '负责区域客户' ? account.regions.join('、') : '全部区域'}。关注区域客户的服务质量、SLA 与续约风险。`}
        actions={<FilterChips options={['全部', ...regions]} value={region} onChange={setRegion} />} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="负责客户" value={rows.length} />
        <StatCard label="平均健康度" value={rows.length ? Math.round(rows.reduce((s, r) => s + r.health, 0) / rows.length) : 0} />
        <StatCard label="SLA 未达标" value={rows.filter((r) => r.sla < r.c.slaTarget).length} tone="danger" />
        <StatCard label="风险提醒" value={risks.length} tone="warn" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="区域客户一览" className="xl:col-span-2"><DataTable columns={cols} rows={rows} empty="当前区域暂无客户" /></Panel>
        <Panel title="风险提醒">
          {risks.length === 0 ? <p className="text-sm text-muted-foreground">暂无风险。</p> : (
            <ul className="space-y-2">{risks.map((r) => <li key={r.k} className="flex items-start gap-2 text-sm"><StatusBadge value={r.c} tone={r.tone} /><span>{r.t}</span></li>)}</ul>
          )}
        </Panel>
        <Panel title="客户健康度对比" className="xl:col-span-3">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows.map((r) => ({ n: r.c.short, 健康度: r.health, 工单: r.reqs, 告警: r.alerts }))}>
                <CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="n" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip />
                <Bar dataKey="健康度" fill="#12120F" radius={[6, 6, 0, 0]} /><Bar dataKey="告警" fill="#D97706" radius={[6, 6, 0, 0]} /><Bar dataKey="工单" fill="#A8A79C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function LDWorkbench() {
  const { state, visibleCustomers, update, account, role, customerName } = useOps();
  const ids = new Set(visibleCustomers.map((c) => c.id));
  const mine = <T extends { customerId: string }>(arr: T[]) => arr.filter((x) => ids.has(x.customerId));
  const deliveries = mine(state.deliveries);
  const deploys = mine(state.deployments);
  const arts = mine(state.artifacts);
  const pending = [
    ...deploys.filter((d) => d.status === '待审批').map((d) => ({ id: d.id, kind: '发布审批', c: d.customerId, text: `${d.app} ${d.version} → ${d.env}`, approve: () => update('deployments', d.id, { status: '待发布', stage: 1 }) })),
    ...deliveries.filter((d) => d.status === '待审批').map((d) => ({ id: d.id, kind: '资源交付', c: d.customerId, text: `${d.project}：${d.resource} ${d.spec} × ${d.qty}`, approve: () => update('deliveries', d.id, { status: '资源编排' }) })),
  ];
  const cards = visibleCustomers.map((c) => {
    const dl = state.deliveries.filter((d) => d.customerId === c.id);
    const bl = state.baselines.filter((b) => b.customerId === c.id);
    const pt = state.patches.filter((p) => p.customerId === c.id);
    const ar = state.artifacts.filter((a) => a.customerId === c.id && a.status !== '未开始');
    const dp = state.deployments.filter((d) => d.customerId === c.id && ['成功', '失败', '已回滚'].includes(d.status));
    const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 100);
    return {
      c,
      metrics: [
        { l: '资源交付完成率', v: pct(dl.filter((d) => d.status === '已交付').length, dl.length) },
        { l: '变更成功率', v: pct(dp.filter((d) => d.status === '成功').length, dp.length) },
        { l: '制品流水线通过率', v: pct(ar.filter((a) => a.status === '成功').length, ar.length) },
        { l: '基线整改闭环率', v: pct(bl.filter((b) => b.status === '已整改' || b.status === '已豁免').length, bl.length) },
        { l: '补丁安装覆盖率', v: pct(pt.reduce((s, p) => s + p.installed, 0), pt.reduce((s, p) => s + p.total, 0)) },
      ],
    };
  });
  return (
    <div>
      <PageHeader eyebrow="工作台" title="交付LD工作台" desc={`${account.name}（${role.name}）· 负责客户：${visibleCustomers.map((c) => c.short).join('、')}。跟踪项目交付进度、变更质量与审批待办。`} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="待我审批" value={pending.length} tone={pending.length ? 'warn' : 'ok'} />
        <StatCard label="交付中资源" value={deliveries.filter((d) => d.status !== '已交付').length} />
        <StatCard label="发布中 / 待发布" value={deploys.filter((d) => d.status === '发布中' || d.status === '待发布').length} />
        <StatCard label="流水线失败" value={arts.filter((a) => a.status === '失败').length} tone="danger" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={`审批待办（${pending.length}）`} className="xl:col-span-2">
          {pending.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">暂无待审批事项。</p> : (
            <ul className="divide-y divide-border/60">
              {pending.map((p) => (
                <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                  <StatusBadge value={p.kind} tone="amber" />
                  <span className="text-sm text-muted-foreground">{customerName(p.c)}</span>
                  <span className="flex-1 text-sm font-medium">{p.text}</span>
                  <Button size="sm" onClick={() => { p.approve(); toast.success(`${p.kind}已审批通过`); }}>审批通过</Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="制品流水线">
          <ul className="space-y-2">
            {arts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate"><span className="text-muted-foreground">{customerName(a.customerId)}</span> · {a.module}</span>
                <StatusBadge value={a.status === '未开始' ? '待执行' : a.status} />
              </li>
            ))}
          </ul>
          <Link to="/devops/artifacts" className="mt-3 inline-flex items-center gap-1 text-sm font-medium hover:underline">进入制品包测试发布 <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ c, metrics }) => (
          <Panel key={c.id} title={c.name}>
            <ul className="space-y-3">
              {metrics.map((m) => (
                <li key={m.l}>
                  <div className="mb-1 flex justify-between text-sm"><span className="text-muted-foreground">{m.l}</span><span className="font-mono font-semibold">{m.v}%</span></div>
                  <Progress2 value={m.v} tone={m.v >= 90 ? 'ok' : m.v >= 60 ? 'warn' : 'danger'} />
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}
