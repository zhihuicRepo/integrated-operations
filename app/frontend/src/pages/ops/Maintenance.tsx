import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Bar, BarChart } from 'recharts';
import { CheckCircle2, Maximize2, Play, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, FilterChips, FormDialog, PageHeader, Panel, SearchBox, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { nowStr, useOps } from '@/store/ops';
import { seriesFor } from '@/data/seed';
import type { Asset, InspectionTask } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Inspection() {
  const { list, add, update } = useOps();
  const tasks = list('inspections');
  const [creating, setCreating] = useState(false);
  const [report, setReport] = useState<InspectionTask | null>(null);

  const run = (t: InspectionTask) => {
    update('inspections', t.id, { status: '执行中' });
    toast.info(`巡检任务「${t.name}」开始执行`);
    setTimeout(() => {
      const warn = Math.floor(Math.random() * 3);
      update('inspections', t.id, {
        status: '已完成', lastRun: nowStr(), pass: 30 + Math.floor(Math.random() * 15), warn, fail: 0,
        findings: warn ? ['磁盘使用率超 80% 阈值', '存在僵尸进程 2 个'].slice(0, warn) : [],
      });
      toast.success(`巡检完成：${t.name}`);
    }, 1800);
  };

  const cols: Column<InspectionTask>[] = [
    { key: 'name', title: '巡检任务', render: (t) => <div><p className="font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.template}</p></div> },
    { key: 'scope', title: '巡检范围', render: (t) => <span className="text-muted-foreground">{t.scope}</span> },
    { key: 'cron', title: '周期', render: (t) => t.cron },
    { key: 'result', title: '最近结果', render: (t) => <span className="font-mono text-xs"><span className="text-green-700">✓{t.pass}</span> · <span className="text-amber-600">!{t.warn}</span> · <span className="text-red-600">✕{t.fail}</span></span> },
    { key: 'last', title: '最近执行', render: (t) => <span className="font-mono text-xs">{t.lastRun}</span> },
    { key: 'status', title: '状态', render: (t) => <StatusBadge value={t.status} /> },
    {
      key: 'op', title: '操作', render: (t) => (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" disabled={t.status === '执行中'} onClick={() => run(t)}><Play className="mr-1 h-3.5 w-3.5" />{t.status === '执行中' ? '执行中…' : '立即执行'}</Button>
          <Button size="sm" variant="ghost" onClick={() => setReport(t)}>报告</Button>
        </div>
      ),
    },
  ];

  const totalWarn = tasks.reduce((s, t) => s + t.warn + t.fail, 0);
  return (
    <div>
      <PageHeader eyebrow="日常维护" title="日常巡检" desc="按客户配置巡检模板与周期，自动生成巡检报告，异常项可一键转工单。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />新建巡检任务</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="巡检任务" value={tasks.length} />
        <StatCard label="今日已执行" value={tasks.filter((t) => t.status === '已完成').length} tone="ok" />
        <StatCard label="异常项" value={totalWarn} tone={totalWarn ? 'warn' : 'ok'} />
        <StatCard label="巡检覆盖率" value="96%" hint="纳管资产中已配置巡检比例" />
      </div>
      <Panel title="巡检任务"><DataTable columns={cols} rows={tasks} /></Panel>

      <FormDialog open={creating} onOpenChange={setCreating} title="新建巡检任务" submitText="创建任务"
        fields={[
          { name: 'name', label: '任务名称', placeholder: '如：月末专项巡检' },
          { name: 'template', label: '巡检模板', type: 'select', options: ['Linux 基础巡检 v3', '数据库巡检 v2', '中间件巡检 v1', 'HTTP 拨测模板', 'Windows 基础巡检 v1'] },
          { name: 'scope', label: '巡检范围', placeholder: '如：生产环境全部主机' },
          { name: 'cron', label: '执行周期', type: 'select', options: ['每天 08:00', '每 4 小时', '每周一 09:00', '每月 1 日'] },
        ]}
        onSubmit={(v) => { add('inspections', { name: v.name, template: v.template, scope: v.scope, cron: v.cron, status: '待执行', lastRun: '—', pass: 0, warn: 0, fail: 0, findings: [] }); toast.success('巡检任务已创建'); }} />

      <Dialog open={!!report} onOpenChange={(v) => !v && setReport(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader><DialogTitle>巡检报告 · {report?.name}</DialogTitle></DialogHeader>
          {report && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-green-50 p-3"><p className="font-mono text-2xl font-bold text-green-700">{report.pass}</p><p className="text-xs">通过</p></div>
                <div className="rounded-xl bg-amber-50 p-3"><p className="font-mono text-2xl font-bold text-amber-700">{report.warn}</p><p className="text-xs">告警</p></div>
                <div className="rounded-xl bg-red-50 p-3"><p className="font-mono text-2xl font-bold text-red-700">{report.fail}</p><p className="text-xs">失败</p></div>
              </div>
              <div>
                <p className="eyebrow mb-2">异常项</p>
                {report.findings.length === 0 ? <p className="text-muted-foreground">无异常项。</p> : (
                  <ul className="space-y-2">{report.findings.map((f) => (
                    <li key={f} className="flex items-center justify-between gap-2 rounded-xl border border-border p-3">
                      <span>{f}</span>
                      <Button size="sm" variant="outline" onClick={() => { add('requests', { title: `[巡检] ${f}`, type: '故障报修', priority: '中', requester: '巡检系统', assignee: '', status: '待受理', slaHours: 8, createdAt: nowStr() }); toast.success('已转为服务工单'); }}>转工单</Button>
                    </li>
                  ))}</ul>
                )}
              </div>
              <p className="text-xs text-muted-foreground">执行时间 {report.lastRun} · 模板 {report.template}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function Screen() {
  const { customer, list } = useOps();
  const assets = list('assets');
  const alerts = list('alerts').filter((a) => a.status !== '已恢复');
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 3000); return () => clearInterval(t); }, []);
  const traffic = useMemo(() => seriesFor(customer.id + tick, 420, 20, 90).map((d, i) => ({ t: `${i}m`, v: d.value + ((tick * 13 + i * 7) % 40) })), [customer.id, tick]);
  const byType = ['主机', '数据库', '中间件', '应用', '网络设备', '容器集群'].map((t) => ({ t, n: assets.filter((a) => a.type === t).length }));
  const [full, setFull] = useState(false);

  return (
    <div>
      <PageHeader eyebrow="日常维护" title="大屏展示" desc="面向客户 NOC 与值班室的实时监控大屏，数据每 3 秒刷新。"
        actions={<Button variant="outline" onClick={() => setFull(true)}><Maximize2 className="mr-1 h-4 w-4" />全屏模式</Button>} />
      <ScreenBody full={full} onExit={() => setFull(false)} customerName={customer.name} assets={assets} alertsCount={alerts.length} alerts={alerts} traffic={traffic} byType={byType} />
    </div>
  );
}

function ScreenBody({ full, onExit, customerName, assets, alertsCount, alerts, traffic, byType }: {
  full: boolean; onExit: () => void; customerName: string; assets: Asset[]; alertsCount: number;
  alerts: ReturnType<ReturnType<typeof useOps>['list']>; traffic: { t: string; v: number }[]; byType: { t: string; n: number }[];
}) {
  const online = assets.filter((a) => a.status === '在线').length;
  return (
    <div className={cn('rounded-2xl bg-[#0B0B09] p-5 text-white shadow-xl', full && 'fixed inset-0 z-50 overflow-auto rounded-none')}>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-white/50">实时运行态势</p>
          <h2 className="text-2xl font-bold">{customerName} · 运维监控中心</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-white/70">{nowStr()}</span>
          {full && <Button size="sm" onClick={onExit}>退出全屏</Button>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: '纳管资产', v: assets.length },
          { l: '在线率', v: `${Math.round((online / Math.max(1, assets.length)) * 100)}%` },
          { l: '活跃告警', v: alertsCount, c: alertsCount ? 'text-red-400' : '' },
          { l: '实时 TPS', v: traffic[traffic.length - 1]?.v ?? 0, c: 'text-primary' },
        ].map((k) => (
          <div key={k.l} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs uppercase tracking-[0.1em] text-white/50">{k.l}</p>
            <p className={cn('mt-1 font-mono text-4xl font-bold', k.c)}>{k.v}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 lg:col-span-2">
          <p className="mb-2 text-sm text-white/70">核心业务交易量（近 20 分钟）</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={traffic}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="t" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1E1F1A', border: 'none', borderRadius: 12 }} />
                <Line dataKey="v" stroke="#FBEB9E" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <p className="mb-2 text-sm text-white/70">资产分布</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byType} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="t" tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                <Bar dataKey="n" fill="#E8E6DF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <p className="mb-3 text-sm text-white/70">活跃告警</p>
          <ul className="space-y-2">
            {alerts.length === 0 && <li className="text-sm text-white/50">当前无活跃告警</li>}
            {alerts.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center gap-3 text-sm">
                <span className={cn('rounded px-1.5 font-mono text-xs', a.level === 'P1' ? 'bg-red-500' : a.level === 'P2' ? 'bg-amber-500 text-black' : 'bg-white/20')}>{a.level}</span>
                <span className="flex-1 truncate">{a.title}</span>
                <span className="font-mono text-xs text-white/50">{a.time.slice(11)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <p className="mb-3 text-sm text-white/70">资产状态矩阵</p>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-9">
            {assets.map((a) => (
              <div key={a.id} title={`${a.name} · ${a.status}`} className={cn('aspect-square rounded-md', a.status === '在线' ? 'bg-green-500/80' : a.status === '离线' ? 'bg-red-500' : 'bg-amber-400')} />
            ))}
          </div>
          <p className="mt-3 text-xs text-white/50">绿色 在线 · 红色 离线 · 黄色 接入中</p>
        </div>
      </div>
    </div>
  );
}

const steps = ['选择对象类型', '填写连接信息', '采集验证'];
export function Onboarding() {
  const { list, add, update, remove } = useOps();
  const assets = list('assets');
  const [q, setQ] = useState('');
  const [type, setType] = useState('全部');
  const [wizard, setWizard] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ type: '主机' as Asset['type'], name: '', ip: '', env: '生产' as Asset['env'] });
  const [verifying, setVerifying] = useState(false);
  const methodOf: Record<Asset['type'], Asset['method']> = { 主机: 'Agent', 数据库: 'Exporter', 中间件: 'JMX', 应用: 'API', 网络设备: 'SNMP', 容器集群: 'Exporter' };

  const rows = assets.filter((a) => (type === '全部' || a.type === type) && (a.name.includes(q) || a.ip.includes(q)));
  const cols: Column<Asset>[] = [
    { key: 'name', title: '监控对象', render: (a) => <div><p className="font-medium">{a.name}</p><p className="font-mono text-xs text-muted-foreground">{a.ip}</p></div> },
    { key: 'type', title: '类型', render: (a) => a.type },
    { key: 'env', title: '环境', render: (a) => a.env },
    { key: 'method', title: '采集方式', render: (a) => <span className="font-mono text-xs">{a.method}</span> },
    { key: 'at', title: '接入时间', render: (a) => <span className="font-mono text-xs">{a.onboardedAt}</span> },
    { key: 'status', title: '状态', render: (a) => <StatusBadge value={a.status} /> },
    {
      key: 'op', title: '操作', render: (a) => (
        <div className="flex gap-1">
          {a.status !== '在线' && <Button size="sm" variant="outline" onClick={() => { update('assets', a.id, { status: '在线' }); toast.success(`${a.name} 已恢复采集`); }}>重新探测</Button>}
          <Button size="icon" variant="ghost" aria-label={`移除 ${a.name}`} onClick={() => { remove('assets', a.id); toast.success('已移除监控对象'); }}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  const finish = () => {
    setVerifying(true);
    setTimeout(() => {
      add('assets', { name: form.name, type: form.type, ip: form.ip, env: form.env, method: methodOf[form.type], status: '在线', onboardedAt: nowStr().slice(0, 10) });
      setVerifying(false); setWizard(false); setStep(0); setForm({ type: '主机', name: '', ip: '', env: '生产' });
      toast.success('监控对象接入成功，已开始采集指标');
    }, 1500);
  };

  return (
    <div>
      <PageHeader eyebrow="日常维护" title="监控对象接入" desc="统一接入主机、数据库、中间件、应用、网络与容器，自动匹配采集方式与告警模板。"
        actions={<Button onClick={() => setWizard(true)}><Plus className="mr-1 h-4 w-4" />接入监控对象</Button>} />
      <Panel extra={<div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><FilterChips options={['全部', '主机', '数据库', '中间件', '应用', '网络设备', '容器集群']} value={type} onChange={setType} /><SearchBox value={q} onChange={setQ} placeholder="搜索名称或 IP" /></div>}>
        <DataTable columns={cols} rows={rows} empty="没有匹配的监控对象" />
      </Panel>

      <Dialog open={wizard} onOpenChange={(v) => { setWizard(v); if (!v) setStep(0); }}>
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader><DialogTitle>接入监控对象</DialogTitle></DialogHeader>
          <ol className="mb-2 flex gap-2">
            {steps.map((s, i) => (
              <li key={s} className={cn('flex-1 rounded-xl border px-3 py-2 text-xs', i === step ? 'border-charcoal bg-charcoal text-white' : i < step ? 'border-border bg-muted' : 'border-border text-muted-foreground')}>{i + 1}. {s}</li>
            ))}
          </ol>
          {step === 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(methodOf) as Asset['type'][]).map((t) => (
                <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, type: t }))}
                  className={cn('rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', form.type === t ? 'border-charcoal bg-primary/40' : 'border-border hover:bg-muted')}>
                  <p className="font-semibold">{t}</p><p className="font-mono text-xs text-muted-foreground">{methodOf[t]}</p>
                </button>
              ))}
            </div>
          )}
          {step === 1 && (
            <div className="grid gap-3">
              <label className="grid gap-1 text-sm">对象名称<input className="h-10 rounded-xl border border-input px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="如 bank-app-07" /></label>
              <label className="grid gap-1 text-sm">IP / 地址<input className="h-10 rounded-xl border border-input px-3 font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={form.ip} onChange={(e) => setForm((f) => ({ ...f, ip: e.target.value }))} placeholder="10.0.0.1" /></label>
              <div className="text-sm">环境<div className="mt-1"><FilterChips options={['生产', '预发', '测试']} value={form.env} onChange={(v) => setForm((f) => ({ ...f, env: v as Asset['env'] }))} /></div></div>
              {(!form.name || !form.ip) && <p className="text-xs text-muted-foreground">请填写对象名称和地址后继续。</p>}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-2 text-sm">
              {['网络连通性检测', `${methodOf[form.type]} 采集端口握手`, '指标样本拉取', '绑定默认告警模板'].map((s, i) => (
                <div key={s} className="flex items-center gap-2 rounded-xl border border-border p-3">
                  <CheckCircle2 className={cn('h-4 w-4', verifying && i > 1 ? 'text-muted-foreground' : 'text-green-600')} />{s}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">{form.type} · {form.name} · {form.ip} · {form.env}</p>
            </div>
          )}
          <div className="mt-2 flex justify-between">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>上一步</Button>
            {step < 2 ? (
              <Button disabled={step === 1 && (!form.name || !form.ip)} onClick={() => setStep((s) => s + 1)}>下一步</Button>
            ) : (
              <Button disabled={verifying} onClick={finish}>{verifying ? '验证中…' : '完成接入'}</Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <p className="mt-4 text-xs text-muted-foreground">接入后可在 <Link className="underline" to="/maintenance/screen">大屏展示</Link> 查看实时状态。</p>
    </div>
  );
}
