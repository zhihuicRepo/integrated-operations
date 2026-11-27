import { useEffect, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Circle, Loader2, Play, Plus, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FilterChips, FormDialog, PageHeader, Panel, SearchBox, StatCard, StatusBadge } from '@/components/ops/common';
import { nowStr, useOps } from '@/store/ops';
import { STAGES, chartOf, dockerfileOf, freshStages, logsFor, valuesOf } from '@/lib/pipeline';
import type { Artifact, PipelineStage } from '@/lib/types';
import { cn } from '@/lib/utils';

const stageIcon = (s: PipelineStage['status']) =>
  s === '成功' ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : s === '失败' ? <XCircle className="h-5 w-5 text-red-600" /> : s === '运行中' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Circle className="h-5 w-5 text-muted-foreground" />;

const bumpPatch = (v: string) => {
  const p = v.split('.').map((x) => Number(x) || 0);
  while (p.length < 3) p.push(0);
  p[2] += 1;
  return p.join('.');
};

export function Artifacts() {
  const { list, add, update, log, account } = useOps();
  const rows = list('artifacts');
  const [selId, setSelId] = useState('');
  const [stageIdx, setStageIdx] = useState(0);
  const [tab, setTab] = useState('日志');
  const [gate, setGate] = useState(0);
  const [creating, setCreating] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  const sel = rows.find((r) => r.id === selId) ?? rows[0];

  const run = (a: Artifact) => {
    const fixed = a.status === '失败';
    const ctx = {
      ...a,
      version: a.status === '未开始' ? a.version : bumpPatch(a.version),
      chartVersion: a.status === '未开始' ? a.chartVersion : bumpPatch(a.chartVersion),
      vulns: fixed ? { ...a.vulns, high: 0 } : a.vulns,
      commit: a.status === '未开始' ? a.commit : Math.random().toString(16).slice(2, 9),
      gate,
    };
    const stages = freshStages();
    update('artifacts', a.id, { status: '运行中', stages, chartTag: '', version: ctx.version, chartVersion: ctx.chartVersion, vulns: ctx.vulns, commit: ctx.commit, triggeredBy: account.name, createdAt: nowStr() }, { action: '运行流水线' });
    setSelId(a.id);
    setTab('日志');
    const step = (i: number) => {
      if (i >= STAGES.length) {
        update('artifacts', a.id, { status: '成功', chartTag: 'tested', stages: [...stages] }, { action: `流水线成功，Chart ${ctx.chartVersion} 标记为 tested` });
        toast.success(`${a.module} 流水线完成，Chart 已标记 tested`);
        return;
      }
      stages[i] = { ...stages[i], status: '运行中' };
      update('artifacts', a.id, { stages: [...stages] }, { silent: true });
      setStageIdx(i);
      timers.current.push(window.setTimeout(() => {
        const failed = (i === 5 && ctx.tests.fail > 0) || (i === 6 && ctx.vulns.high > gate);
        stages[i] = { ...stages[i], status: failed ? '失败' : '成功', duration: 10 + i * 8 + Math.floor(Math.random() * 6), logs: logsFor(i, ctx) };
        if (failed) {
          update('artifacts', a.id, { status: '失败', stages: [...stages] }, { action: `流水线在「${STAGES[i]}」失败` });
          toast.error(`${a.module} 在「${STAGES[i]}」阶段失败`);
          return;
        }
        update('artifacts', a.id, { stages: [...stages] }, { silent: true });
        step(i + 1);
      }, 900));
    };
    step(0);
  };

  const stage = sel?.stages[stageIdx];
  const files: Record<string, string> = sel ? { Dockerfile: dockerfileOf(sel), 'Chart.yaml': chartOf(sel), 'values.yaml': valuesOf(sel) } : {};

  return (
    <div>
      <PageHeader eyebrow="产研平台" title="制品包测试发布" desc="代码拉取 → 构建 → 生成 Dockerfile → 生成 Chart 包 → 发布测试环境 → 接口测试 → 漏洞扫描 → 更新 Chart 版本标记，全流程自动化。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />新建制品流水线</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="制品流水线" value={rows.length} />
        <StatCard label="已标记 tested" value={rows.filter((r) => r.chartTag === 'tested').length} tone="ok" />
        <StatCard label="运行中" value={rows.filter((r) => r.status === '运行中').length} />
        <StatCard label="失败待修复" value={rows.filter((r) => r.status === '失败').length} tone="danger" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <Panel title="制品列表">
          <ul className="space-y-2">
            {rows.length === 0 && <li className="text-sm text-muted-foreground">暂无制品，点击右上角新建。</li>}
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => { setSelId(r.id); setStageIdx(Math.max(0, r.stages.findIndex((s) => s.status === '失败' || s.status === '运行中'))); }}
                  className={cn('w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', sel?.id === r.id ? 'border-charcoal bg-muted' : 'border-border hover:bg-muted/60')}>
                  <div className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{r.module}</span><StatusBadge value={r.status === '未开始' ? '待执行' : r.status === '运行中' ? '执行中' : r.status} /></div>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{r.branch} · {r.commit}</p>
                  <p className="font-mono text-xs">镜像 {r.version} · Chart {r.chartVersion}{r.chartTag && <span className="ml-1 rounded bg-primary px-1 text-primary-foreground">{r.chartTag}</span>}</p>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        {sel && (
          <div className="grid content-start gap-4">
            <Panel title={`${sel.app} · ${sel.module}`} extra={
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">高危漏洞门禁 ≤
                  <Input aria-label="高危漏洞门禁" type="number" min={0} value={gate} onChange={(e) => setGate(Math.max(0, Number(e.target.value) || 0))} className="h-8 w-16 rounded-lg font-mono" />
                </label>
                <Button size="sm" disabled={sel.status === '运行中'} onClick={() => run(sel)}><Play className="mr-1 h-3.5 w-3.5" />{sel.status === '运行中' ? '运行中…' : sel.status === '失败' ? '修复后重新运行' : sel.status === '未开始' ? '运行流水线' : '重新构建'}</Button>
              </div>}>
              <p className="mb-4 font-mono text-xs text-muted-foreground">{sel.repo} · 触发人 {sel.triggeredBy} · {sel.createdAt}</p>
              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
                {sel.stages.map((s, i) => (
                  <li key={s.name}>
                    <button type="button" onClick={() => setStageIdx(i)}
                      className={cn('flex h-full w-full flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        stageIdx === i ? 'border-charcoal bg-muted' : 'border-border hover:bg-muted/60', s.status === '失败' && 'border-red-300 bg-red-50')}>
                      {stageIcon(s.status)}
                      <span className="font-mono text-[11px] text-muted-foreground">0{i + 1}</span>
                      <span className="text-xs font-semibold leading-tight">{s.name}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">{s.duration ? `${s.duration}s` : '—'}</span>
                    </button>
                  </li>
                ))}
              </ol>
              {sel.status === '失败' && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">流水线在「{sel.stages.find((s) => s.status === '失败')?.name}」阶段被拦截。修复后点击“修复后重新运行”，系统会自动递增版本号并重新执行。</p>}
            </Panel>

            <Panel extra={<FilterChips options={['日志', '测试报告', '漏洞报告', '制品文件']} value={tab} onChange={setTab} />}>
              {tab === '日志' && (
                <div>
                  <p className="eyebrow mb-2">{stage?.name} · {stage?.status}</p>
                  <pre className="min-h-40 overflow-x-auto rounded-xl bg-charcoal p-4 font-mono text-xs leading-relaxed text-white/90">{stage?.logs.length ? stage.logs.join('\n') : stage?.status === '运行中' ? '执行中…' : '该阶段尚未执行'}</pre>
                </div>
              )}
              {tab === '测试报告' && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <StatCard label="用例总数" value={sel.tests.total} />
                  <StatCard label="通过" value={sel.tests.pass} tone="ok" />
                  <StatCard label="失败" value={sel.tests.fail} tone={sel.tests.fail ? 'danger' : undefined} />
                  <p className="text-sm text-muted-foreground sm:col-span-3">{sel.stages[5].status === '成功' ? '接口自动化测试已通过，核心接口 P99 182ms。' : '接口测试阶段尚未执行完成。'}</p>
                </div>
              )}
              {tab === '漏洞报告' && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <StatCard label="高危" value={sel.vulns.high} tone={sel.vulns.high ? 'danger' : 'ok'} />
                  <StatCard label="中危" value={sel.vulns.medium} tone="warn" />
                  <StatCard label="低危" value={sel.vulns.low} />
                  <p className="text-sm text-muted-foreground sm:col-span-3">扫描工具 Trivy · 当前门禁：高危漏洞 ≤ {gate}。{sel.vulns.high > gate ? '当前制品不满足门禁要求。' : '满足门禁要求。'}</p>
                </div>
              )}
              {tab === '制品文件' && (
                <div className="grid gap-3 lg:grid-cols-3">
                  {Object.entries(files).map(([name, body]) => (
                    <div key={name}>
                      <p className="eyebrow mb-1.5">{name}</p>
                      <pre className="overflow-x-auto rounded-xl bg-charcoal p-3 font-mono text-[11px] leading-relaxed text-white/90">{body}</pre>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        )}
      </div>

      <FormDialog open={creating} onOpenChange={setCreating} title="新建制品流水线" submitText="创建"
        fields={[
          { name: 'app', label: '应用名称', placeholder: '如：网上银行' },
          { name: 'module', label: '服务模块', placeholder: '如：bank-account-service' },
          { name: 'repo', label: '代码仓库', placeholder: 'https://git.ops.local/xxx.git' },
          { name: 'branch', label: '分支', defaultValue: 'release/1.0' },
          { name: 'version', label: '镜像版本', defaultValue: '1.0.0' },
          { name: 'chartVersion', label: 'Chart 版本', defaultValue: '0.1.0' },
        ]}
        onSubmit={(v) => {
          add('artifacts', {
            app: v.app, module: v.module, repo: v.repo, branch: v.branch, commit: Math.random().toString(16).slice(2, 9), version: v.version, chartVersion: v.chartVersion,
            chartTag: '', status: '未开始', stages: freshStages(), triggeredBy: account.name, createdAt: nowStr(), tests: { total: 96, pass: 96, fail: 0 }, vulns: { high: 0, medium: 2, low: 6 },
          });
          log('制品包测试发布', '创建流水线', v.module);
          toast.success('制品流水线已创建');
        }} />
    </div>
  );
}

const hashOf = (s: string) => Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const seq = (seed: number, n: number, base: number, amp: number) =>
  Array.from({ length: n }, (_, i) => Math.max(0, Math.round(base + Math.sin((i + seed) / 2.3) * amp + ((seed * (i + 3)) % 7) - 3)));

const RANGES: Record<string, number> = { '近 1 小时': 60, '近 6 小时': 360, '近 24 小时': 1440 };

export function Observability() {
  const { list, customer } = useOps();
  const assets = list('assets');
  const [type, setType] = useState('应用');
  const targets = assets.filter((a) => (type === '应用' ? a.type === '应用' : a.type !== '应用'));
  const [targetId, setTargetId] = useState('');
  const target = targets.find((t) => t.id === targetId) ?? targets[0];
  const [range, setRange] = useState('近 1 小时');
  const [tab, setTab] = useState('Metric 指标');
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('全部');
  const [traceId, setTraceId] = useState('');
  const alerts = list('alerts').filter((a) => a.asset === target?.name);
  const deploys = list('deployments').filter((d) => d.app === target?.name);
  const configs = list('configChanges').filter((c) => c.target === target?.name);

  const data = useMemo(() => {
    if (!target) return null;
    const seed = hashOf(target.id + range);
    const mins = RANGES[range];
    const step = mins / 12;
    const now = Date.now();
    const label = (i: number) => {
      const d = new Date(now - (11 - i) * step * 60000);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };
    const isApp = target.type === '应用';
    const m1 = seq(seed, 12, isApp ? 860 : 54, isApp ? 220 : 16);
    const m2 = seq(seed + 5, 12, isApp ? 140 : 63, isApp ? 60 : 10);
    const m3 = seq(seed + 9, 12, isApp ? 12 : 38, isApp ? 10 : 12);
    const metrics = m1.map((v, i) => ({ t: label(i), a: v, b: m2[i], c: isApp ? +(m3[i] / 10).toFixed(2) : m3[i] }));
    const svc = [target.name, 'ops-gateway', `${target.name}-service`, 'user-center', 'MySQL', 'Redis'];
    const traces = Array.from({ length: 10 }, (_, i) => {
      const dur = 40 + ((seed >> (i % 8)) % 900);
      const err = (seed + i) % 7 === 0;
      return {
        id: `${(seed + i * 7919).toString(16).slice(0, 8)}${i}`, op: ['POST /api/order/submit', 'GET /api/account/balance', 'POST /api/pay/confirm', 'GET /api/user/profile'][i % 4],
        dur, err, time: label(11 - (i % 12)),
        spans: [
          { svc: svc[1], name: '路由转发', start: 0, d: dur },
          { svc: svc[2], name: 'Controller', start: 4, d: dur - 8 },
          { svc: svc[3], name: 'Feign: 用户鉴权', start: 8, d: Math.round(dur * 0.15) },
          { svc: svc[4], name: 'SELECT orders', start: Math.round(dur * 0.25), d: Math.round(dur * (err ? 0.6 : 0.35)) },
          { svc: svc[5], name: 'GET cache', start: Math.round(dur * 0.7), d: Math.round(dur * 0.05) + 1 },
        ],
      };
    });
    const msgs: [string, string][] = [
      ['INFO', 'Request completed status=200 cost=86ms'], ['WARN', 'HikariPool - Connection is not available, request timed out after 3000ms'],
      ['ERROR', 'java.net.SocketTimeoutException: Read timed out at PaymentClient.confirm'], ['INFO', 'Scheduled task [syncOrder] finished, 1,204 rows'],
      ['DEBUG', 'Cache hit key=user:profile:10086'], ['WARN', 'GC pause (G1 Evacuation Pause) 412ms'], ['INFO', 'Health check UP'],
      ['ERROR', 'Duplicate entry for key PRIMARY, orderNo=202611260003'],
    ];
    const logs = Array.from({ length: 24 }, (_, i) => {
      const [lv, msg] = msgs[(seed + i * 3) % msgs.length];
      return { id: `L${i}`, time: `${label(11 - (i % 12))}:${String((seed + i * 13) % 60).padStart(2, '0')}`, level: lv, msg, host: `${target.ip}`, trace: traces[i % traces.length].id };
    });
    return { metrics, traces, logs, isApp };
  }, [target, range]);

  if (!target || !data) return <div><PageHeader eyebrow="产研平台" title="可观测中心" /><Panel><p className="text-sm text-muted-foreground">当前客户暂无可观测对象，请先接入监控对象。</p></Panel></div>;

  const events = [
    ...alerts.map((a) => ({ k: a.id, time: a.time, kind: '告警', text: `[${a.level}] ${a.title}`, tone: a.level === 'P1' ? 'red' : 'amber' })),
    ...deploys.map((d) => ({ k: d.id, time: d.createdAt, kind: '发布', text: `${d.version} ${d.strategy}发布 · ${d.status}`, tone: 'blue' })),
    ...configs.map((c) => ({ k: c.id, time: c.createdAt, kind: '配置变更', text: `${c.item}：${c.before} → ${c.after}`, tone: 'blue' })),
    { k: 'k8s-1', time: nowStr(), kind: 'K8s 事件', text: data.isApp ? 'Pod 滚动更新完成，3/3 Ready' : '节点磁盘压力检测正常', tone: 'gray' },
    { k: 'k8s-2', time: nowStr().slice(0, 11) + '06:12', kind: 'K8s 事件', text: data.isApp ? 'Pod OOMKilled，已自动重启 (restartCount=1)' : 'kubelet 证书即将过期（30 天）', tone: 'amber' },
  ].sort((a, b) => b.time.localeCompare(a.time));

  const errRate = Math.round((data.traces.filter((t) => t.err).length / data.traces.length) * 1000) / 10;
  const p99 = Math.max(...data.traces.map((t) => t.dur));
  const logs = data.logs.filter((l) => (level === '全部' || l.level === level) && (l.msg.toLowerCase().includes(q.toLowerCase()) || l.trace.includes(q)));
  const trace = data.traces.find((t) => t.id === traceId) ?? data.traces[0];
  const mLabels = data.isApp ? ['QPS', '平均响应 (ms)', '错误率 (%)'] : ['CPU (%)', '内存 (%)', '磁盘 IO (MB/s)'];
  const axis = { axisLine: false, tickLine: false, tick: { fontSize: 11, fill: '#5C5B53' } };

  return (
    <div>
      <PageHeader eyebrow="产研平台" title="可观测中心" desc={`${customer.short} · 围绕基础设施与应用，聚合 Metric 指标、Trace 链路、Log 日志与 Event 事件。`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterChips options={['应用', '基础设施']} value={type} onChange={(v) => { setType(v); setTargetId(''); }} />
            <Select value={target.id} onValueChange={setTargetId}>
              <SelectTrigger aria-label="观测对象" className="h-9 w-48 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{targets.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger aria-label="时间范围" className="h-9 w-32 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.keys(RANGES).map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        } />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label={mLabels[0]} value={data.metrics[11].a} hint={`${target.type} · ${target.ip}`} />
        <StatCard label="Trace 错误率" value={`${errRate}%`} tone={errRate > 5 ? 'danger' : 'ok'} hint={`最慢链路 ${p99}ms`} />
        <StatCard label="ERROR 日志" value={data.logs.filter((l) => l.level === 'ERROR').length} tone="warn" />
        <StatCard label="关联事件" value={events.length} />
      </div>

      <Panel extra={<FilterChips options={['Metric 指标', 'Trace 链路', 'Log 日志', 'Event 事件']} value={tab} onChange={setTab} />}>
        {tab === 'Metric 指标' && (
          <div className="grid gap-4 lg:grid-cols-3">
            {(['a', 'b', 'c'] as const).map((k, i) => (
              <div key={k} className="rounded-xl border border-border/70 p-4">
                <p className="eyebrow mb-2">{mLabels[i]}</p>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    {i === 0 ? (
                      <AreaChart data={data.metrics}><CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="t" {...axis} /><YAxis {...axis} width={40} /><Tooltip />
                        <Area dataKey={k} name={mLabels[i]} stroke="#12120F" fill="#FBEB9E" fillOpacity={0.6} strokeWidth={2} /></AreaChart>
                    ) : (
                      <LineChart data={data.metrics}><CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="t" {...axis} /><YAxis {...axis} width={40} /><Tooltip />
                        <Line dataKey={k} name={mLabels[i]} stroke={i === 2 ? '#DC2626' : '#12120F'} strokeWidth={2} dot={false} /></LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'Trace 链路' && (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
            <ul className="space-y-1.5">
              {data.traces.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setTraceId(t.id)} className={cn('flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', trace.id === t.id ? 'border-charcoal bg-muted' : 'border-border hover:bg-muted/60')}>
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', t.err ? 'bg-red-500' : 'bg-green-600')} />
                    <span className="flex-1 truncate">{t.op}</span>
                    <span className={cn('font-mono text-xs', t.dur > 500 && 'text-amber-700')}>{t.dur}ms</span>
                  </button>
                </li>
              ))}
            </ul>
            <div>
              <p className="eyebrow">TraceId <span className="font-mono normal-case">{trace.id}</span></p>
              <p className="mb-3 mt-1 text-sm font-semibold">{trace.op} · {trace.dur}ms {trace.err && <StatusBadge value="异常" tone="red" />}</p>
              <ul className="space-y-2">
                {trace.spans.map((s, i) => (
                  <li key={i} className="grid grid-cols-[130px_1fr] items-center gap-2 text-xs">
                    <span className="truncate"><span className="font-medium">{s.svc}</span><span className="block text-muted-foreground">{s.name}</span></span>
                    <div className="relative h-5 rounded bg-muted">
                      <div className={cn('absolute h-5 rounded', trace.err && i === 3 ? 'bg-red-500' : 'bg-charcoal')} style={{ left: `${(s.start / trace.dur) * 100}%`, width: `${Math.max(2, (s.d / trace.dur) * 100)}%` }} />
                      <span className="absolute right-1 top-0.5 font-mono text-[10px]">{s.d}ms</span>
                    </div>
                  </li>
                ))}
              </ul>
              <Button size="sm" variant="outline" className="mt-4" onClick={() => { setQ(trace.id); setLevel('全部'); setTab('Log 日志'); }}>查看关联日志</Button>
            </div>
          </div>
        )}

        {tab === 'Log 日志' && (
          <div>
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <FilterChips options={['全部', 'ERROR', 'WARN', 'INFO', 'DEBUG']} value={level} onChange={setLevel} />
              <SearchBox value={q} onChange={setQ} placeholder="关键字或 TraceId" />
            </div>
            <div className="max-h-[420px] overflow-auto rounded-xl bg-charcoal p-3 font-mono text-xs leading-relaxed text-white/90">
              {logs.length === 0 && <p className="text-white/50">没有匹配的日志</p>}
              {logs.map((l) => (
                <p key={l.id} className="whitespace-nowrap">
                  <span className="text-white/50">{l.time}</span>{' '}
                  <span className={cn(l.level === 'ERROR' ? 'text-red-400' : l.level === 'WARN' ? 'text-amber-300' : l.level === 'DEBUG' ? 'text-white/50' : 'text-green-400')}>{l.level.padEnd(5)}</span>{' '}
                  <span className="text-white/50">[{l.host}] trace={l.trace}</span> {l.msg}
                </p>
              ))}
            </div>
          </div>
        )}

        {tab === 'Event 事件' && (
          <ol className="space-y-3 border-l-2 border-border pl-4">
            {events.map((e) => (
              <li key={e.k} className="relative text-sm">
                <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-charcoal" />
                <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-muted-foreground">{e.time}</span><StatusBadge value={e.kind} tone={e.tone as 'red'} /></div>
                <p className="mt-0.5">{e.text}</p>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
