import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FilterChips, PageHeader, Panel, Progress2, StatCard } from '@/components/ops/common';
import { useOps } from '@/store/ops';
import { seriesFor } from '@/data/seed';

const axis = { axisLine: false, tickLine: false, tick: { fontSize: 11, fill: '#5C5B53' } };

export function Capacity() {
  const { customer, list } = useOps();
  const [metric, setMetric] = useState('CPU');
  const base = { CPU: 58, 内存: 66, 存储: 72, 带宽: 41 }[metric] ?? 50;
  const data = useMemo(() => {
    const hist = seriesFor(customer.id + metric, base, 12, 8).map((d) => ({ label: d.label, 实际: d.value, 预测: null as number | null }));
    const last = hist[hist.length - 1].实际;
    const fut = Array.from({ length: 6 }, (_, i) => ({ label: `+${(i + 1) * 5}天`, 实际: null as number | null, 预测: Math.min(100, last + (i + 1) * 3) }));
    hist[hist.length - 1].预测 = last;
    return [...hist, ...fut];
  }, [customer.id, metric, base]);
  const hosts = list('assets').filter((a) => a.type === '主机' || a.type === '数据库');
  const usage = hosts.map((h, i) => ({ ...h, u: (base + ((i * 17 + customer.id.charCodeAt(1)) % 35)) % 100 })).sort((a, b) => b.u - a.u);
  const exhaust = Math.max(5, Math.round((85 - (data[11].实际 ?? 60)) / 0.6));
  return (
    <div>
      <PageHeader eyebrow="优化提升" title="容量管理" desc="基于历史趋势进行容量预测，提前识别资源瓶颈并给出扩容建议。" />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label={`${metric} 平均使用率`} value={`${data[11].实际}%`} />
        <StatCard label="预计达到 85% 阈值" value={`${exhaust} 天`} tone={exhaust < 30 ? 'warn' : 'ok'} />
        <StatCard label="高水位资源" value={usage.filter((u) => u.u >= 80).length} tone="danger" />
        <StatCard label="低利用率资源" value={usage.filter((u) => u.u < 30).length} hint="可回收或降配" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="使用率趋势与预测" className="xl:col-span-2" extra={<FilterChips options={['CPU', '内存', '存储', '带宽']} value={metric} onChange={setMetric} />}>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="label" {...axis} /><YAxis domain={[0, 100]} {...axis} unit="%" /><Tooltip /><Legend />
                <Line dataKey="实际" stroke="#12120F" strokeWidth={2} dot={false} connectNulls={false} />
                <Line dataKey="预测" stroke="#D97706" strokeDasharray="6 4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="资源水位排行">
          <ul className="space-y-3">
            {usage.slice(0, 7).map((h) => (
              <li key={h.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="truncate">{h.name}</span><span className="font-mono">{h.u}%</span></div>
                <Progress2 value={h.u} tone={h.u >= 80 ? 'danger' : h.u >= 65 ? 'warn' : 'dark'} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title="扩容建议" className="mt-4">
        <ul className="divide-y divide-border/60 text-sm">
          {usage.filter((u) => u.u >= 70).slice(0, 4).map((h) => (
            <li key={h.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span><b>{h.name}</b> {metric}使用率 {h.u}%，建议扩容 50% 或横向增加 1 个节点</span>
              <Button size="sm" variant="outline" onClick={() => toast.success('已生成资源申请，请在「资源交付」中跟进')}>生成扩容申请</Button>
            </li>
          ))}
          {usage.filter((u) => u.u >= 70).length === 0 && <li className="py-3 text-muted-foreground">当前无扩容建议</li>}
        </ul>
      </Panel>
    </div>
  );
}

export function Health() {
  const { list, customer } = useOps();
  const alerts = list('alerts').filter((a) => a.status !== '已恢复');
  const baselines = list('baselines');
  const deploys = list('deployments');
  const apps = list('assets').filter((a) => a.type === '应用');
  const seed = customer.id.charCodeAt(1);
  const dims = [
    { d: '可用性', v: 96 - alerts.filter((a) => a.level === 'P1').length * 6 },
    { d: '性能', v: 82 - alerts.filter((a) => a.level === 'P2').length * 3 },
    { d: '容量', v: 74 + (seed % 10) },
    { d: '安全合规', v: Math.round((baselines.filter((b) => b.status === '已整改' || b.status === '已豁免').length / Math.max(1, baselines.length)) * 100) },
    { d: '变更稳定', v: 70 + deploys.filter((d) => d.status === '成功').length * 6 },
    { d: '可观测性', v: 88 },
  ].map((x) => ({ ...x, v: Math.max(20, Math.min(100, x.v)) }));
  const total = Math.round(dims.reduce((s, x) => s + x.v, 0) / dims.length);
  const grade = total >= 90 ? 'A' : total >= 80 ? 'B' : total >= 70 ? 'C' : 'D';
  return (
    <div>
      <PageHeader eyebrow="优化提升" title="系统健康度画像" desc="从可用性、性能、容量、安全合规、变更稳定、可观测性六个维度为客户系统打分。" />
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl bg-charcoal p-6 text-white shadow-md">
          <p className="text-xs uppercase tracking-[0.1em] text-white/60">综合健康评分</p>
          <p className="mt-2 font-mono text-7xl font-bold">{total}</p>
          <p className="mt-1 text-sm text-white/70">评级 <span className="rounded-md bg-primary px-2 py-0.5 font-bold text-primary-foreground">{grade}</span></p>
          <ul className="mt-6 space-y-2 text-sm">
            {dims.map((x) => (
              <li key={x.d} className="flex justify-between border-b border-white/10 pb-2"><span className="text-white/70">{x.d}</span><span className="font-mono">{x.v}</span></li>
            ))}
          </ul>
        </section>
        <Panel title="六维画像" className="xl:col-span-2">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={dims}>
                <PolarGrid stroke="#E2E2DE" /><PolarAngleAxis dataKey="d" tick={{ fontSize: 12, fill: '#110F0D' }} /><PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="v" stroke="#12120F" fill="#FBEB9E" fillOpacity={0.6} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <Panel title="应用系统健康明细" className="mt-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {apps.map((a, i) => {
            const s = Math.max(55, total - alerts.filter((x) => x.asset === a.name).length * 12 + ((i * 7) % 9) - 4);
            return (
              <div key={a.id} className="rounded-xl border border-border/70 p-4">
                <div className="flex items-center justify-between"><p className="font-semibold">{a.name}</p><span className="font-mono text-xl font-bold">{s}</span></div>
                <div className="mt-2"><Progress2 value={s} tone={s >= 85 ? 'ok' : s >= 70 ? 'warn' : 'danger'} /></div>
                <p className="mt-2 text-xs text-muted-foreground">{alerts.filter((x) => x.asset === a.name).length} 条活跃告警 · {a.env}</p>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

export function Analytics() {
  const { customer, list } = useOps();
  const months = ['6月', '7月', '8月', '9月', '10月', '11月'];
  const seed = customer.id.charCodeAt(1) % 5;
  const ops = months.map((m, i) => ({ m, MTTR: 72 - i * 7 + seed, MTBF: 180 + i * 22 + seed * 3, 变更成功率: 92 + i + (seed % 2), 工单量: 120 + ((i * 31 + seed * 7) % 60) }));
  const reqs = list('requests');
  const byType = ['账号权限', '故障报修', '咨询', '数据操作', '网络策略'].map((t) => ({ t, n: reqs.filter((r) => r.type === t).length * 12 + ((t.length * 7 + seed) % 15) }));
  return (
    <div>
      <PageHeader eyebrow="优化提升" title="数据分析" desc="运维运营指标月度分析，支撑客户月报与服务改进。" actions={<Button variant="outline" onClick={() => toast.success(`${customer.short} 11 月运维月报已生成`)}>生成客户月报</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="MTTR（分钟）" value={ops[5].MTTR} hint="较 6 月下降 49%" tone="ok" />
        <StatCard label="MTBF（小时）" value={ops[5].MTBF} hint="持续提升" />
        <StatCard label="变更成功率" value={`${ops[5].变更成功率}%`} tone="ok" />
        <StatCard label="本月工单量" value={ops[5].工单量} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="MTTR / MTBF 趋势">
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={ops}><CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="m" {...axis} /><YAxis yAxisId="l" {...axis} /><YAxis yAxisId="r" orientation="right" {...axis} /><Tooltip /><Legend />
              <Line yAxisId="l" dataKey="MTTR" stroke="#DC2626" strokeWidth={2} /><Line yAxisId="r" dataKey="MTBF" stroke="#12120F" strokeWidth={2} /></LineChart>
          </ResponsiveContainer></div>
        </Panel>
        <Panel title="变更成功率">
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <AreaChart data={ops}><CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="m" {...axis} /><YAxis domain={[85, 100]} {...axis} unit="%" /><Tooltip />
              <Area dataKey="变更成功率" stroke="#12120F" fill="#FBEB9E" fillOpacity={0.6} strokeWidth={2} /></AreaChart>
          </ResponsiveContainer></div>
        </Panel>
        <Panel title="月度工单量">
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={ops}><CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="m" {...axis} /><YAxis {...axis} /><Tooltip /><Bar dataKey="工单量" fill="#12120F" radius={[6, 6, 0, 0]} /></BarChart>
          </ResponsiveContainer></div>
        </Panel>
        <Panel title="服务请求类型分布">
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={byType} layout="vertical" margin={{ left: 10 }}><XAxis type="number" {...axis} /><YAxis type="category" dataKey="t" width={70} {...axis} /><Tooltip /><Bar dataKey="n" name="数量" fill="#6B6A60" radius={[0, 6, 6, 0]} /></BarChart>
          </ResponsiveContainer></div>
        </Panel>
      </div>
    </div>
  );
}
