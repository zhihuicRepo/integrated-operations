import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, ClipboardCheck, FileCog, LifeBuoy, PlugZap, Rocket, Siren } from 'lucide-react';
import { PageHeader, Panel, StatCard, StatusBadge } from '@/components/ops/common';
import { useOps } from '@/store/ops';
import { seriesFor } from '@/data/seed';
import { onDutyAt } from '@/lib/duty';

const quick = [
  { to: '/incident/alerts', label: '处理告警', icon: Siren },
  { to: '/service/requests', label: '受理工单', icon: LifeBuoy },
  { to: '/change/deploy', label: '发起发布', icon: Rocket },
  { to: '/change/config', label: '配置变更', icon: FileCog },
  { to: '/maintenance/inspection', label: '执行巡检', icon: ClipboardCheck },
  { to: '/maintenance/onboarding', label: '接入监控', icon: PlugZap },
];

export default function Workbench() {
  const { customer, list, state } = useOps();
  const assets = list('assets');
  const alerts = list('alerts');
  const openAlerts = alerts.filter((a) => a.status !== '已恢复');
  const requests = list('requests').filter((r) => r.status !== '已关闭');
  const deploys = list('deployments');
  const configs = list('configChanges');
  const incidents = list('incidents').filter((i) => i.status === '处理中');
  const onDuty = onDutyAt(state.dutyConfig, state.dutyOverrides, new Date());
  const online = assets.filter((a) => a.status === '在线').length;
  const health = Math.max(60, 100 - openAlerts.reduce((s, a) => s + ({ P1: 8, P2: 4, P3: 2, P4: 1 }[a.level]), 0));
  const avail = seriesFor(customer.id, 99, 14, 0).map((d, i) => ({ ...d, value: +(99.9 + Math.sin(i + customer.id.length) * 0.08).toFixed(3) }));

  const todos = [
    ...deploys.filter((d) => d.status === '待审批').map((d) => ({ id: d.id, text: `发布审批：${d.app} ${d.version}`, to: '/change/deploy', tag: '待审批' })),
    ...configs.filter((c) => c.status === '待审批').map((c) => ({ id: c.id, text: `配置审批：${c.item}`, to: '/change/config', tag: '待审批' })),
    ...requests.filter((r) => r.status === '待受理').map((r) => ({ id: r.id, text: `工单受理：${r.title}`, to: '/service/requests', tag: '待受理' })),
    ...openAlerts.filter((a) => a.status === '未处理').map((a) => ({ id: a.id, text: `告警认领：${a.title}`, to: '/incident/alerts', tag: a.level })),
  ];

  return (
    <div>
      <PageHeader eyebrow="Workbench · 客户全景" title={`${customer.name}`} desc={`${customer.industry}行业 · ${customer.tier}服务客户 · SLA 目标 ${customer.slaTarget}% · 客户接口人 ${customer.contact}（${customer.phone}） · 合同至 ${customer.contractEnd}`} />

      <section className="mb-6 grid gap-4 overflow-hidden rounded-2xl bg-charcoal p-6 text-white shadow-md md:grid-cols-[1.2fr_2fr]">
        <div>
          <p className="text-xs uppercase tracking-[0.1em] text-white/60">综合健康度</p>
          <p className="mt-2 font-mono text-6xl font-bold">{health}<span className="text-2xl text-white/60"> /100</span></p>
          <p className="mt-2 text-sm text-white/70">{openAlerts.length} 条未恢复告警 · {incidents.length} 起处理中故障 · 资产在线率 {Math.round((online / assets.length) * 100)}%</p>
          {incidents.length > 0 && (
            <Link to="/incident/recovery" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-charcoal">
              进入故障处置 <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        <div className="h-44">
          <p className="mb-2 text-xs uppercase tracking-[0.1em] text-white/60">近 14 天业务可用率 (%)</p>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={avail} margin={{ left: -10, right: 8 }}>
              <defs><linearGradient id="av" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FBEB9E" stopOpacity={0.5} /><stop offset="100%" stopColor="#FBEB9E" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[99.7, 100]} tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1E1F1A', border: 'none', borderRadius: 12, color: '#fff' }} />
              <Area dataKey="value" stroke="#FBEB9E" fill="url(#av)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="纳管资产" value={assets.length} hint={`在线 ${online} · 离线 ${assets.filter((a) => a.status === '离线').length}`} />
        <StatCard label="未恢复告警" value={openAlerts.length} tone={openAlerts.some((a) => a.level === 'P1') ? 'danger' : 'warn'} hint={`P1 ${openAlerts.filter((a) => a.level === 'P1').length} 条`} />
        <StatCard label="进行中工单" value={requests.length} hint={`待受理 ${requests.filter((r) => r.status === '待受理').length}`} />
        <StatCard label="本周变更" value={deploys.length + configs.length} hint={`成功率 ${Math.round((deploys.filter((d) => d.status === '成功').length / Math.max(1, deploys.filter((d) => ['成功', '失败', '已回滚'].includes(d.status)).length)) * 100)}%`} tone="ok" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={`我的待办（${todos.length}）`} className="xl:col-span-2">
          {todos.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">暂无待办，一切正常。</p> : (
            <ul className="divide-y divide-border/60">
              {todos.map((t) => (
                <li key={t.id}>
                  <Link to={t.to} className="flex items-center gap-3 rounded-lg px-2 py-3 text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <StatusBadge value={t.tag} />
                    <span className="flex-1 truncate">{t.text}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="grid gap-4">
          <Panel title="今日值班">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-charcoal text-sm font-medium text-white">{onDuty?.primary.slice(0, 1)}</div>
              <div>
                <p className="font-semibold">{onDuty?.primary} <span className="text-xs font-normal text-muted-foreground">主值班</span></p>
                <p className="text-xs text-muted-foreground">备岗 {onDuty?.backup} · {onDuty?.slot.name} {onDuty?.slot.start}-{onDuty?.slot.end}</p>
              </div>
            </div>
            <Link to="/workbench/duty" className="mt-3 inline-block text-sm font-medium underline-offset-4 hover:underline">进入值班工作台</Link>
          </Panel>
          <Panel title="快捷入口">
            <div className="grid grid-cols-3 gap-2">
              {quick.map((q) => (
                <Link key={q.to} to={q.to} className="flex flex-col items-center gap-1.5 rounded-xl border border-border/70 p-3 text-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <q.icon className="h-5 w-5" aria-hidden />{q.label}
                </Link>
              ))}
            </div>
          </Panel>
        </div>
        <Panel title="变更日历" className="xl:col-span-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {deploys.map((d) => (
              <div key={d.id} className="rounded-xl border border-border/70 p-4">
                <div className="flex items-center justify-between"><span className="font-mono text-xs text-muted-foreground">{d.createdAt}</span><StatusBadge value={d.status} /></div>
                <p className="mt-2 font-semibold">{d.app}</p>
                <p className="text-xs text-muted-foreground">{d.version} · {d.env} · {d.strategy}发布</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
