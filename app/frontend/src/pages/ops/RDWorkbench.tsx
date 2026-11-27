import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DataTable, FilterChips, FormDialog, PageHeader, Panel, SearchBox, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { isEngineer, nowStr, useOps } from '@/store/ops';
import type { GovTask, OpsState } from '@/lib/types';
import { cn } from '@/lib/utils';

type Sev = '高' | '中' | '低';
type IssueType = 'Trace错误率' | 'ERROR日志' | '告警关联' | '发布失败/回滚' | '高危漏洞' | '流水线失败' | '缺陷复盘' | '基础设施异常';

interface Issue {
  id: string;
  customerId: string;
  app: string;
  version: string;
  type: IssueType;
  severity: Sev;
  evidence: string;
  suggestion: string;
}

interface AppMetric {
  customerId: string;
  app: string;
  version: string;
  errorLogs: number;
  traceErr: number;
  p99: number;
}

const SUGGEST: Record<IssueType, string> = {
  Trace错误率: '按 TraceId 定位异常 Span，补充下游超时与熔断配置，纳入下一迭代修复',
  ERROR日志: '归类 TOP 异常堆栈，修复高频异常并补充单元测试，治理日志级别',
  告警关联: '结合告警时间线与版本发布记录做根因分析，修复后补充监控阈值',
  '发布失败/回滚': '复盘发布失败原因，补充灰度验证用例与自动回滚检查项',
  高危漏洞: '升级存在漏洞的依赖组件并重新走制品流水线，通过门禁后再发布',
  流水线失败: '修复失败阶段问题后重新运行流水线，Chart 标记 tested 后再交付',
  缺陷复盘: '跟踪复盘改进项闭环，将缺陷场景加入回归测试集',
  基础设施异常: '与运维协同排查主机/中间件状态，评估应用侧连接池与重试策略',
};

const hashOf = (s: string) => Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const SEV_RANK: Record<Sev, number> = { 高: 0, 中: 1, 低: 2 };

function analyze(state: OpsState, customerIds: string[]) {
  const metrics: AppMetric[] = [];
  const issues: Issue[] = [];
  const push = (i: Omit<Issue, 'id' | 'suggestion'>, ref = '') => issues.push({ ...i, id: `${i.customerId}|${i.app}|${i.type}|${i.version}${ref ? `|${ref}` : ''}`, suggestion: SUGGEST[i.type] });

  customerIds.forEach((cid) => {
    const assets = state.assets.filter((a) => a.customerId === cid);
    const alerts = state.alerts.filter((a) => a.customerId === cid && a.status !== '已恢复');
    const deploys = state.deployments.filter((d) => d.customerId === cid);
    const arts = state.artifacts.filter((a) => a.customerId === cid);

    assets.filter((a) => a.type === '应用').forEach((app) => {
      const dep = deploys.find((d) => d.app === app.name);
      const art = arts.find((a) => a.app === app.name);
      const version = dep?.version ?? (art ? `v${art.version}` : 'v1.0.0');
      const appAlerts = alerts.filter((a) => a.asset === app.name);
      const h = hashOf(app.id);
      const errorLogs = 6 + (h % 30) + appAlerts.length * 18 + (dep && ['失败', '已回滚'].includes(dep.status) ? 25 : 0);
      const traceErr = +((h % 25) / 10 + appAlerts.filter((a) => a.level === 'P1').length * 4.2 + appAlerts.filter((a) => a.level === 'P2').length * 1.5).toFixed(1);
      const p99 = 180 + (h % 400) + appAlerts.length * 120;
      metrics.push({ customerId: cid, app: app.name, version, errorLogs, traceErr, p99 });

      if (traceErr > 3) push({ customerId: cid, app: app.name, version, type: 'Trace错误率', severity: traceErr > 6 ? '高' : '中', evidence: `Trace 错误率 ${traceErr}%，P99 ${p99}ms` });
      if (errorLogs > 40) push({ customerId: cid, app: app.name, version, type: 'ERROR日志', severity: errorLogs > 60 ? '高' : '中', evidence: `近 1 小时 ERROR 日志 ${errorLogs} 条` });
      appAlerts.filter((a) => a.level === 'P1' || a.level === 'P2').forEach((a) =>
        push({ customerId: cid, app: app.name, version, type: '告警关联', severity: a.level === 'P1' ? '高' : '中', evidence: `[${a.level}] ${a.title}（${a.status}）` }, a.id));
      if (dep && ['失败', '已回滚'].includes(dep.status)) push({ customerId: cid, app: app.name, version: dep.version, type: '发布失败/回滚', severity: '高', evidence: `${dep.env}${dep.strategy}发布 ${dep.status}` });
      state.postmortems.filter((p) => p.customerId === cid && p.title.includes(app.name) && ['软件缺陷', '变更引发'].includes(p.category))
        .forEach((p) => push({ customerId: cid, app: app.name, version, type: '缺陷复盘', severity: p.actions.every((x) => x.done) ? '低' : '中', evidence: `${p.category}：${p.title}，改进项 ${p.actions.filter((x) => x.done).length}/${p.actions.length}` }, p.id));
    });

    arts.forEach((a) => {
      const v = `v${a.version}`;
      if (a.vulns.high > 0) push({ customerId: cid, app: a.app, version: v, type: '高危漏洞', severity: '高', evidence: `${a.module} 镜像高危漏洞 ${a.vulns.high} 个，中危 ${a.vulns.medium} 个` }, a.id);
      if (a.status === '失败') push({ customerId: cid, app: a.app, version: v, type: '流水线失败', severity: '中', evidence: `${a.module} 在「${a.stages.find((s) => s.status === '失败')?.name ?? '未知'}」阶段失败` }, a.id);
    });

    assets.filter((a) => a.type !== '应用').forEach((a) => {
      const infAlerts = alerts.filter((x) => x.asset === a.name);
      if (a.status === '离线' || infAlerts.length) {
        push({
          customerId: cid, app: `基础设施 · ${a.name}`, version: a.type, type: '基础设施异常', severity: a.status === '离线' || infAlerts.some((x) => x.level === 'P1' || x.level === 'P2') ? '中' : '低',
          evidence: [a.status === '离线' ? '对象离线' : '', ...infAlerts.map((x) => `[${x.level}] ${x.title}`)].filter(Boolean).join('；'),
        });
      }
    });
  });

  issues.sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity]);
  return { metrics, issues };
}

const TYPES: IssueType[] = ['Trace错误率', 'ERROR日志', '告警关联', '发布失败/回滚', '高危漏洞', '流水线失败', '缺陷复盘', '基础设施异常'];
const TYPE_COLOR = ['#12120F', '#6B6A60', '#D97706', '#DC2626', '#991B1B', '#A8A79C', '#2563EB', '#16A34A'];
const GOV_NEXT: Record<GovTask['status'], GovTask['status'] | null> = { 待治理: '治理中', 治理中: '已完成', 已完成: null };

export default function RDWorkbench() {
  const { state, visibleCustomers, customerName, sysAdd, sysUpdate, setCustomerId, account } = useOps();
  const [cf, setCf] = useState('全部客户');
  const appList = useMemo(() => state.assets.filter((a) => a.type === '应用' && visibleCustomers.some((c) => c.id === a.customerId)).map((a) => ({ id: a.id, name: a.name, customerId: a.customerId })), [state.assets, visibleCustomers]);
  const allNames = appList.map((a) => a.name);
  const mine = (account.apps ?? []).filter((n) => allNames.includes(n));
  const [picked, setPicked] = useState<string[] | null>(null);
  useEffect(() => { setPicked(null); }, [account.id]);
  const selected = picked ?? (mine.length ? mine : allNames);
  const sel = new Set(selected);
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  const mode = same(selected, allNames) ? '全部应用' : mine.length && same(selected, mine) ? '我负责的应用' : '自定义应用';
  const toggleApp = (n: string) => setPicked(sel.has(n) ? selected.filter((x) => x !== n) : [...selected, n]);
  const inScope = (app: string) => app.startsWith('基础设施') || sel.has(app);
  const [sev, setSev] = useState('全部');
  const [q, setQ] = useState('');
  const [govIssue, setGovIssue] = useState<Issue | null>(null);

  const ids = visibleCustomers.filter((c) => (cf === '全部客户' || c.short === cf) && appList.some((a) => a.customerId === c.id && sel.has(a.name))).map((c) => c.id);
  const raw = useMemo(() => analyze(state, ids), [state, ids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const metrics = raw.metrics.filter((m) => sel.has(m.app));
  const issues = raw.issues.filter((i) => inScope(i.app));
  const tasks = state.govTasks.filter((t) => ids.includes(t.customerId) && inScope(t.app));
  const taskOf = (i: Issue) => tasks.find((t) => t.issueKey === i.id);
  const shown = issues.filter((i) => (sev === '全部' || i.severity === sev) && [i.app, i.version, i.type, i.evidence, customerName(i.customerId)].some((x) => x.includes(q)));
  const owners = state.accounts.filter((a) => a.status === '启用' && (state.roles.find((r) => r.id === a.roleId)?.name === '项目开发' || isEngineer(state, a))).map((a) => a.name);

  const overview = ids.map((cid) => {
    const m = metrics.filter((x) => x.customerId === cid);
    const iss = issues.filter((x) => x.customerId === cid);
    const arts = state.artifacts.filter((a) => a.customerId === cid);
    const infra = state.assets.filter((a) => a.customerId === cid && a.type !== '应用');
    return {
      id: cid,
      apps: m,
      infraBad: infra.filter((a) => a.status !== '在线').length + iss.filter((x) => x.type === '基础设施异常').length,
      infraTotal: infra.length,
      errorLogs: m.reduce((s, x) => s + x.errorLogs, 0),
      traceErr: m.length ? +(m.reduce((s, x) => s + x.traceErr, 0) / m.length).toFixed(1) : 0,
      vulns: arts.reduce((s, a) => s + a.vulns.high, 0),
      high: iss.filter((x) => x.severity === '高').length,
      total: iss.length,
      gov: state.govTasks.filter((t) => t.customerId === cid && t.status !== '已完成').length,
    };
  });

  const versions = Object.values(issues.filter((i) => !i.app.startsWith('基础设施')).reduce<Record<string, { key: string; app: string; version: string; customers: Set<string>; types: Set<IssueType>; high: number; n: number }>>((acc, i) => {
    const k = `${i.app}@${i.version}`;
    acc[k] ??= { key: k, app: i.app, version: i.version, customers: new Set(), types: new Set(), high: 0, n: 0 };
    acc[k].customers.add(i.customerId);
    acc[k].types.add(i.type);
    acc[k].n += 1;
    if (i.severity === '高') acc[k].high += 1;
    return acc;
  }, {})).sort((a, b) => b.high - a.high || b.n - a.n);

  const chart = ids.map((cid) => ({ c: customerName(cid), ...Object.fromEntries(TYPES.map((t) => [t, issues.filter((i) => i.customerId === cid && i.type === t).length])) }));

  const ovCols: Column<(typeof overview)[number]>[] = [
    { key: 'c', title: '客户', render: (r) => <span className="whitespace-nowrap font-medium">{customerName(r.id)}</span> },
    { key: 'v', title: '应用版本', className: 'min-w-[220px]', render: (r) => <div className="flex flex-wrap gap-1">{r.apps.map((a) => <span key={a.app} className="rounded-md bg-muted px-1.5 py-0.5 text-xs">{a.app} <span className="font-mono">{a.version}</span></span>)}</div> },
    { key: 'i', title: '基础设施异常', render: (r) => <span className={cn('font-mono', r.infraBad && 'text-amber-700')}>{r.infraBad}/{r.infraTotal}</span> },
    { key: 'e', title: 'ERROR 日志', render: (r) => <span className="font-mono">{r.errorLogs}</span> },
    { key: 't', title: 'Trace 错误率', render: (r) => <span className={cn('font-mono', r.traceErr > 3 && 'text-red-600')}>{r.traceErr}%</span> },
    { key: 'vu', title: '高危漏洞', render: (r) => <span className={cn('font-mono', r.vulns && 'text-red-600')}>{r.vulns}</span> },
    { key: 'n', title: '产研问题', render: (r) => <span className="font-mono">{r.total}{r.high > 0 && <span className="ml-1 text-red-600">（高×{r.high}）</span>}</span> },
    { key: 'g', title: '治理中', render: (r) => <span className="font-mono">{r.gov}</span> },
    { key: 'op', title: '操作', render: (r) => <Button size="sm" variant="ghost" onClick={() => setCf(customerName(r.id))}>只看该客户</Button> },
  ];

  const issueCols: Column<Issue>[] = [
    { key: 'c', title: '客户', render: (i) => <span className="whitespace-nowrap">{customerName(i.customerId)}</span> },
    { key: 'a', title: '应用 / 版本', render: (i) => <div><p className="font-medium">{i.app}</p><p className="font-mono text-xs text-muted-foreground">{i.version}</p></div> },
    { key: 't', title: '问题类型', render: (i) => <StatusBadge value={i.type} tone="dark" /> },
    { key: 's', title: '严重度', render: (i) => <StatusBadge value={i.severity} /> },
    { key: 'e', title: '证据', className: 'min-w-[220px]', render: (i) => <span className="text-xs">{i.evidence}</span> },
    { key: 'g', title: '治理建议', className: 'min-w-[220px]', render: (i) => <span className="text-xs text-muted-foreground">{i.suggestion}</span> },
    {
      key: 'op', title: '治理', render: (i) => {
        const t = taskOf(i);
        return t ? <div className="text-xs"><StatusBadge value={t.status} tone={t.status === '已完成' ? 'green' : t.status === '治理中' ? 'blue' : 'amber'} /><p className="mt-1 text-muted-foreground">{t.owner} · {t.due}</p></div>
          : <Button size="sm" variant="outline" onClick={() => setGovIssue(i)}><Plus className="mr-1 h-3.5 w-3.5" />治理任务</Button>;
      },
    },
  ];

  const openGov = tasks.filter((t) => t.status !== '已完成').length;
  const avgTrace = metrics.length ? (metrics.reduce((s, x) => s + x.traceErr, 0) / metrics.length).toFixed(1) : '0';

  return (
    <div>
      <PageHeader eyebrow="工作台" title="产研工作台" desc={`${account.name} 的产研视角：默认展开本人负责的应用，汇总相关客户的应用版本、基础设施、ERROR 日志、Trace 错误率、漏洞与发布质量，定位问题关联的版本并跟踪治理。`}
        actions={<FilterChips options={['全部客户', ...visibleCustomers.map((c) => c.short)]} value={cf} onChange={setCf} />} />

      <Panel title="应用视角" className="mb-4" extra={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={mode === '我负责的应用' ? 'default' : 'outline'} disabled={!mine.length} onClick={() => setPicked(mine)}>我负责的应用（{mine.length}）</Button>
          <Button size="sm" variant={mode === '全部应用' ? 'default' : 'outline'} onClick={() => setPicked(allNames)}>全部应用（{allNames.length}）</Button>
        </div>}>
        <p className="mb-3 text-sm text-muted-foreground">
          当前：<span className="font-medium text-foreground">{mode}</span> · 已选 {selected.length} 个应用，涉及 {ids.length} 家客户
          {!mine.length && '。当前账号未配置负责应用，默认展示全部应用，可在账号管理中配置。'}
        </p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleCustomers.map((c) => (
            <div key={c.id} className="rounded-xl border border-border/70 p-3">
              <p className="eyebrow mb-2">{c.short}</p>
              <div className="flex flex-wrap gap-1.5">
                {appList.filter((a) => a.customerId === c.id).map((a) => {
                  const on = sel.has(a.name);
                  return (
                    <button key={a.id} type="button" aria-pressed={on} onClick={() => toggleApp(a.name)}
                      className={cn('h-8 rounded-full border px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-charcoal bg-charcoal text-white' : 'border-border hover:bg-muted')}>
                      {a.name}{mine.includes(a.name) && <span className={cn('ml-1', on ? 'text-primary' : 'text-muted-foreground')}>· 我负责</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {selected.length === 0 && <p className="mt-3 text-sm text-red-600">未选择任何应用，请至少选择一个应用。</p>}
      </Panel>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="涉及客户" value={new Set(issues.map((i) => i.customerId)).size} hint={`共 ${ids.length} 家`} />
        <StatCard label="产研问题" value={issues.length} hint={`高 ${issues.filter((i) => i.severity === '高').length} · 中 ${issues.filter((i) => i.severity === '中').length}`} tone="warn" />
        <StatCard label="问题关联版本" value={versions.length} />
        <StatCard label="平均 Trace 错误率" value={`${avgTrace}%`} tone={Number(avgTrace) > 3 ? 'danger' : 'ok'} />
        <StatCard label="ERROR 日志" value={metrics.reduce((s, x) => s + x.errorLogs, 0)} hint="近 1 小时" />
        <StatCard label="治理进行中" value={openGov} hint={`已完成 ${tasks.length - openGov}`} />
      </div>

      <Panel title="客户产研概览" className="mb-4"><DataTable columns={ovCols} rows={overview} empty="暂无可见客户" /></Panel>

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="版本关联分析">
          {versions.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">暂无与版本相关的问题。</p> : (
            <ul className="divide-y divide-border/60">
              {versions.slice(0, 8).map((v) => (
                <li key={v.key} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                  <div className="sm:w-48">
                    <p className="font-semibold">{v.app}</p>
                    <p className="font-mono text-xs text-muted-foreground">{v.version} · 影响 {Array.from(v.customers).map(customerName).join('、')}</p>
                  </div>
                  <div className="flex flex-1 flex-wrap gap-1">{Array.from(v.types).map((t) => <StatusBadge key={t} value={t} tone="gray" />)}</div>
                  <span className="font-mono text-sm">{v.n} 个问题{v.high > 0 && <span className="text-red-600"> · 高 {v.high}</span>}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/devops/artifacts" className="mt-2 inline-flex items-center gap-1 text-sm font-medium hover:underline">查看制品与版本流水线 <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Panel>
        <Panel title="客户问题类型分布">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid vertical={false} stroke="#E2E2DE" /><XAxis dataKey="c" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} allowDecimals={false} /><Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
                {TYPES.map((t, i) => <Bar key={t} dataKey={t} stackId="a" fill={TYPE_COLOR[i]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title={`产研问题清单（${shown.length}）`} className="mb-4" extra={<div className="flex flex-col gap-2 sm:flex-row sm:items-center"><FilterChips options={['全部', '高', '中', '低']} value={sev} onChange={setSev} /><SearchBox value={q} onChange={setQ} placeholder="应用、版本、问题" /></div>}>
        <DataTable columns={issueCols} rows={shown} empty="没有匹配的产研问题" />
      </Panel>

      <Panel title="治理看板">
        <div className="grid gap-3 md:grid-cols-3">
          {(['待治理', '治理中', '已完成'] as const).map((st) => (
            <div key={st} className="rounded-xl bg-muted/60 p-3">
              <p className="eyebrow mb-2">{st} · {tasks.filter((t) => t.status === st).length}</p>
              <ul className="space-y-2">
                {tasks.filter((t) => t.status === st).length === 0 && <li className="text-xs text-muted-foreground">暂无任务</li>}
                {tasks.filter((t) => t.status === st).map((t) => {
                  const next = GOV_NEXT[t.status];
                  return (
                    <li key={t.id} className="rounded-xl bg-card p-3 shadow-xs">
                      <p className="text-xs text-muted-foreground">{customerName(t.customerId)} · {t.app} <span className="font-mono">{t.version}</span></p>
                      <p className="mt-1 text-sm font-medium">{t.issue}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{t.action}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs">{t.owner} · 截止 {t.due}</span>
                        {next && <Button size="sm" variant="outline" onClick={() => { sysUpdate('govTasks', t.id, { status: next }, `状态变更为「${next}」`); toast.success(`治理任务已更新为「${next}」`); }}>{next === '治理中' ? '开始治理' : '完成'}</Button>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">治理完成后可在 <button type="button" className="underline" onClick={() => setCustomerId(ids[0])}>对应客户</button> 的 <Link to="/devops/observability" className="underline">可观测中心</Link> 复核指标是否回落。</p>
      </Panel>

      <FormDialog open={!!govIssue} onOpenChange={(v) => !v && setGovIssue(null)} title={`创建治理任务 · ${govIssue?.app ?? ''} ${govIssue?.version ?? ''}`} desc={govIssue ? `${customerName(govIssue.customerId)} · ${govIssue.type}：${govIssue.evidence}` : ''} submitText="创建任务"
        fields={[
          { name: 'action', label: '治理措施', type: 'textarea', defaultValue: govIssue?.suggestion },
          { name: 'owner', label: '负责人', type: 'select', options: owners.length ? owners : ['未分配'] },
          { name: 'due', label: '截止日期', defaultValue: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) },
        ]}
        onSubmit={(v) => {
          if (!govIssue) return;
          sysAdd('govTasks', { customerId: govIssue.customerId, issueKey: govIssue.id, app: govIssue.app, version: govIssue.version, issue: `${govIssue.type}：${govIssue.evidence}`, action: v.action, owner: v.owner, due: v.due, status: '待治理', createdAt: nowStr() });
          setGovIssue(null);
          toast.success('治理任务已创建');
        }} />
    </div>
  );
}
