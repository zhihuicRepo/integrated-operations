import { useState } from 'react';
import { Check, Plus, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, FilterChips, FormDialog, PageHeader, Panel, Progress2, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { nowStr, useOps } from '@/store/ops';
import type { BaselineItem, ConfigChange, Deployment, Patch } from '@/lib/types';
import { cn } from '@/lib/utils';

const stages = ['审批', '构建', '预发验证', '生产发布', '验证完成'];

export function Deploy() {
  const { list, add, update } = useOps();
  const rows = list('deployments');
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState('全部');

  const advance = (d: Deployment) => {
    update('deployments', d.id, { status: '发布中', stage: Math.max(1, d.stage) });
    let s = Math.max(1, d.stage);
    const t = setInterval(() => {
      s += 1;
      if (s >= 4) {
        clearInterval(t);
        update('deployments', d.id, { status: '成功', stage: 4 });
        toast.success(`${d.app} ${d.version} 发布成功`);
      } else update('deployments', d.id, { stage: s });
    }, 1000);
  };

  const cols: Column<Deployment>[] = [
    { key: 'app', title: '应用 / 版本', render: (d) => <div><p className="font-medium">{d.app}</p><p className="font-mono text-xs text-muted-foreground">{d.version}</p></div> },
    { key: 'env', title: '环境 · 策略', render: (d) => `${d.env} · ${d.strategy}` },
    {
      key: 'pipe', title: '流水线', className: 'min-w-[240px]', render: (d) => (
        <div className="flex items-center gap-1">
          {stages.map((s, i) => (
            <div key={s} title={s} className={cn('h-2 flex-1 rounded-full', i < d.stage || d.status === '成功' ? 'bg-green-600' : i === d.stage && d.status === '发布中' ? 'animate-pulse bg-charcoal' : d.status === '失败' && i === d.stage ? 'bg-red-500' : 'bg-muted')} />
          ))}
          <span className="ml-2 whitespace-nowrap text-xs text-muted-foreground">{stages[Math.min(d.stage, 4)]}</span>
        </div>
      ),
    },
    { key: 'who', title: '申请人', render: (d) => d.applicant },
    { key: 'status', title: '状态', render: (d) => <StatusBadge value={d.status} /> },
    {
      key: 'op', title: '操作', render: (d) => (
        <div className="flex gap-1">
          {d.status === '待审批' && <>
            <Button size="sm" variant="outline" onClick={() => { update('deployments', d.id, { status: '待发布', stage: 1 }); toast.success('发布单已审批通过'); }}><Check className="mr-1 h-3.5 w-3.5" />通过</Button>
            <Button size="sm" variant="ghost" onClick={() => { update('deployments', d.id, { status: '失败' }); toast('发布单已驳回'); }}>驳回</Button>
          </>}
          {d.status === '待发布' && <Button size="sm" onClick={() => advance(d)}>执行发布</Button>}
          {d.status === '成功' && <Button size="sm" variant="ghost" onClick={() => { update('deployments', d.id, { status: '已回滚' }); toast.success(`${d.app} 已回滚至上一版本`); }}><RotateCcw className="mr-1 h-3.5 w-3.5" />回滚</Button>}
        </div>
      ),
    },
  ];
  const shown = rows.filter((r) => filter === '全部' || r.status === filter);
  const finished = rows.filter((r) => ['成功', '失败', '已回滚'].includes(r.status));
  return (
    <div>
      <PageHeader eyebrow="变更发布" title="部署发布" desc="发布单审批 → 构建 → 预发验证 → 生产发布 → 验证，支持滚动、蓝绿、灰度与一键回滚。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />新建发布单</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="发布单" value={rows.length} />
        <StatCard label="待审批" value={rows.filter((r) => r.status === '待审批').length} tone="warn" />
        <StatCard label="发布中" value={rows.filter((r) => r.status === '发布中').length} />
        <StatCard label="发布成功率" value={`${finished.length ? Math.round((finished.filter((r) => r.status === '成功').length / finished.length) * 100) : 100}%`} tone="ok" />
      </div>
      <Panel extra={<FilterChips options={['全部', '待审批', '待发布', '发布中', '成功', '失败', '已回滚']} value={filter} onChange={setFilter} />}>
        <DataTable columns={cols} rows={shown} />
      </Panel>
      <FormDialog open={creating} onOpenChange={setCreating} title="新建发布单" submitText="提交审批"
        fields={[
          { name: 'app', label: '应用名称', placeholder: '如：网上银行' },
          { name: 'version', label: '目标版本', placeholder: 'v3.2.0' },
          { name: 'env', label: '发布环境', type: 'select', options: ['生产', '预发', '测试'] },
          { name: 'strategy', label: '发布策略', type: 'select', options: ['灰度', '滚动', '蓝绿'] },
        ]}
        onSubmit={(v) => { add('deployments', { app: v.app, version: v.version, env: v.env as Deployment['env'], strategy: v.strategy as Deployment['strategy'], applicant: '当前用户', status: '待审批', stage: 0, createdAt: nowStr() }); toast.success('发布单已提交审批'); }} />
    </div>
  );
}

export function ConfigChangePage() {
  const { list, add, update } = useOps();
  const rows = list('configChanges');
  const [creating, setCreating] = useState(false);
  const [diff, setDiff] = useState<ConfigChange | null>(null);
  const cols: Column<ConfigChange>[] = [
    { key: 'item', title: '配置项', render: (c) => <div><p className="font-medium">{c.item}</p><p className="text-xs text-muted-foreground">{c.target}</p></div> },
    { key: 'diff', title: '变更内容', render: (c) => <span className="font-mono text-xs"><span className="text-red-600 line-through">{c.before}</span> → <span className="text-green-700">{c.after}</span></span> },
    { key: 'reason', title: '变更原因', render: (c) => <span className="text-muted-foreground">{c.reason}</span> },
    { key: 'status', title: '状态', render: (c) => <StatusBadge value={c.status} /> },
    {
      key: 'op', title: '操作', render: (c) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => setDiff(c)}>对比</Button>
          {c.status === '待审批' && <>
            <Button size="sm" variant="outline" aria-label="通过" onClick={() => { update('configChanges', c.id, { status: '已通过' }); toast.success('配置变更已审批通过'); }}><Check className="h-3.5 w-3.5" /></Button>
            <Button size="sm" variant="ghost" aria-label="驳回" onClick={() => { update('configChanges', c.id, { status: '已驳回' }); toast('配置变更已驳回'); }}><X className="h-3.5 w-3.5" /></Button>
          </>}
          {c.status === '已通过' && <Button size="sm" onClick={() => { update('configChanges', c.id, { status: '已生效' }); toast.success('配置已下发并生效'); }}>下发生效</Button>}
        </div>
      ),
    },
  ];
  return (
    <div>
      <PageHeader eyebrow="变更发布" title="配置变更" desc="配置项版本化管理，变更前后差异对比、审批后统一下发，全程留痕可追溯。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />申请配置变更</Button>} />
      <Panel><DataTable columns={cols} rows={rows} /></Panel>
      <FormDialog open={creating} onOpenChange={setCreating} title="申请配置变更"
        fields={[
          { name: 'item', label: '配置项', placeholder: '如：Redis maxmemory' },
          { name: 'target', label: '目标对象', placeholder: '如：Redis-会话集群' },
          { name: 'before', label: '当前值' },
          { name: 'after', label: '目标值' },
          { name: 'reason', label: '变更原因', type: 'textarea' },
        ]}
        onSubmit={(v) => { add('configChanges', { item: v.item, target: v.target, before: v.before, after: v.after, reason: v.reason, applicant: '当前用户', status: '待审批', createdAt: nowStr() }); toast.success('配置变更已提交审批'); }} />
      <Dialog open={!!diff} onOpenChange={(v) => !v && setDiff(null)}>
        <DialogContent className="max-w-xl rounded-2xl">
          <DialogHeader><DialogTitle>配置差异 · {diff?.item}</DialogTitle></DialogHeader>
          {diff && (
            <div className="space-y-3 text-sm">
              <div className="overflow-hidden rounded-xl border border-border font-mono text-xs">
                <div className="bg-red-50 px-4 py-2 text-red-700">- {diff.before}</div>
                <div className="bg-green-50 px-4 py-2 text-green-800">+ {diff.after}</div>
              </div>
              <p><span className="text-muted-foreground">目标对象：</span>{diff.target}</p>
              <p><span className="text-muted-foreground">变更原因：</span>{diff.reason}</p>
              <p><span className="text-muted-foreground">申请人：</span>{diff.applicant} · {diff.createdAt}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function Baseline() {
  const { list, update } = useOps();
  const rows = list('baselines');
  const [cat, setCat] = useState('全部');
  const fixed = rows.filter((r) => r.status === '已整改' || r.status === '已豁免').length;
  const next: Record<BaselineItem['status'], BaselineItem['status'] | null> = { 待整改: '整改中', 整改中: '已整改', 已整改: null, 已豁免: null };
  const cols: Column<BaselineItem>[] = [
    { key: 'rule', title: '基线规则', render: (b) => <span className="font-medium">{b.rule}</span> },
    { key: 'cat', title: '类别', render: (b) => b.category },
    { key: 'asset', title: '不合规资产', render: (b) => <span className="font-mono text-xs">{b.asset}</span> },
    { key: 'risk', title: '风险', render: (b) => <StatusBadge value={b.risk} /> },
    { key: 'owner', title: '责任人', render: (b) => b.owner },
    { key: 'status', title: '状态', render: (b) => <StatusBadge value={b.status} /> },
    {
      key: 'op', title: '操作', render: (b) => (
        <div className="flex gap-1">
          {next[b.status] && <Button size="sm" variant="outline" onClick={() => { update('baselines', b.id, { status: next[b.status]! }); toast.success(`已更新为「${next[b.status]}」`); }}>{b.status === '待整改' ? '开始整改' : '完成整改'}</Button>}
          {b.status === '待整改' && <Button size="sm" variant="ghost" onClick={() => { update('baselines', b.id, { status: '已豁免' }); toast('已申请豁免'); }}>豁免</Button>}
        </div>
      ),
    },
  ];
  return (
    <div>
      <PageHeader eyebrow="变更发布" title="基线整改" desc="依据等保 2.0 及客户安全基线自动核查，生成整改清单并跟踪闭环。"
        actions={<Button variant="outline" onClick={() => toast.success('基线核查已完成，结果已刷新')}>重新核查</Button>} />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Panel title="基线合规率" className="md:col-span-1">
          <p className="font-mono text-4xl font-bold">{Math.round((fixed / Math.max(1, rows.length)) * 100)}%</p>
          <div className="mt-3"><Progress2 value={(fixed / Math.max(1, rows.length)) * 100} tone="ok" /></div>
          <p className="mt-2 text-xs text-muted-foreground">{fixed} / {rows.length} 项已闭环</p>
        </Panel>
        <StatCard label="高风险待整改" value={rows.filter((r) => r.risk === '高' && r.status !== '已整改' && r.status !== '已豁免').length} tone="danger" />
        <StatCard label="整改中" value={rows.filter((r) => r.status === '整改中').length} tone="warn" />
      </div>
      <Panel extra={<FilterChips options={['全部', '账号口令', '访问控制', '日志审计', '服务配置', '内核参数']} value={cat} onChange={setCat} />}>
        <DataTable columns={cols} rows={rows.filter((r) => cat === '全部' || r.category === cat)} />
      </Panel>
    </div>
  );
}

export function PatchPage() {
  const { list, update } = useOps();
  const rows = list('patches');
  const install = (p: Patch) => {
    update('patches', p.id, { status: '安装中' });
    let n = p.installed;
    const t = setInterval(() => {
      n += 1;
      if (n >= p.total) { clearInterval(t); update('patches', p.id, { installed: p.total, status: '已完成' }); toast.success(`${p.code} 已全部安装`); }
      else update('patches', p.id, { installed: n });
    }, 500);
  };
  const cols: Column<Patch>[] = [
    { key: 'code', title: '补丁', render: (p) => <div><p className="font-mono text-xs text-muted-foreground">{p.code}</p><p className="font-medium">{p.name}</p></div> },
    { key: 'sev', title: '等级', render: (p) => <StatusBadge value={p.severity} /> },
    { key: 'os', title: '适用系统', render: (p) => <span className="text-muted-foreground">{p.os}</span> },
    { key: 'prog', title: '安装进度', className: 'min-w-[180px]', render: (p) => <div><Progress2 value={(p.installed / p.total) * 100} tone={p.status === '已完成' ? 'ok' : 'dark'} /><p className="mt-1 font-mono text-xs">{p.installed}/{p.total} 台</p></div> },
    { key: 'win', title: '维护窗口', render: (p) => <span className="font-mono text-xs">{p.window}</span> },
    { key: 'status', title: '状态', render: (p) => <StatusBadge value={p.status} /> },
    {
      key: 'op', title: '操作', render: (p) => (
        <>
          {p.status === '待评估' && <Button size="sm" variant="outline" onClick={() => { update('patches', p.id, { status: '已排期' }); toast.success('影响评估完成，已排入维护窗口'); }}>评估并排期</Button>}
          {p.status === '已排期' && <Button size="sm" onClick={() => install(p)}>开始安装</Button>}
        </>
      ),
    },
  ];
  return (
    <div>
      <PageHeader eyebrow="变更发布" title="补丁管理" desc="对接漏洞情报，评估补丁影响范围，在维护窗口内分批安装并回传结果。" />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="补丁总数" value={rows.length} />
        <StatCard label="紧急补丁" value={rows.filter((r) => r.severity === '紧急' && r.status !== '已完成').length} tone="danger" />
        <StatCard label="待评估" value={rows.filter((r) => r.status === '待评估').length} tone="warn" />
        <StatCard label="安装覆盖率" value={`${Math.round((rows.reduce((s, r) => s + r.installed, 0) / Math.max(1, rows.reduce((s, r) => s + r.total, 0))) * 100)}%`} tone="ok" />
      </div>
      <Panel><DataTable columns={cols} rows={rows} /></Panel>
    </div>
  );
}
