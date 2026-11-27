import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DataTable, FilterChips, FormDialog, PageHeader, Panel, SearchBox, StatCard, StatusBadge, type Column } from '@/components/ops/common';
import { nowStr, useOps } from '@/store/ops';
import type { ResourceDelivery, ServiceRequest } from '@/lib/types';
import { cn } from '@/lib/utils';

const reqFlow: Record<ServiceRequest['status'], { next: ServiceRequest['status']; label: string } | null> = {
  待受理: { next: '处理中', label: '受理' },
  处理中: { next: '待确认', label: '提交方案' },
  待确认: { next: '已关闭', label: '客户确认关闭' },
  已关闭: null,
};

export function Requests() {
  const { list, add, update } = useOps();
  const rows = list('requests');
  const [creating, setCreating] = useState(false);
  const [status, setStatus] = useState('全部');
  const [q, setQ] = useState('');
  const shown = rows.filter((r) => (status === '全部' || r.status === status) && r.title.includes(q));
  const cols: Column<ServiceRequest>[] = [
    { key: 'id', title: '工单号', render: (r) => <span className="font-mono text-xs">{r.id.split('-').slice(0, 2).join('-')}</span> },
    { key: 'title', title: '请求内容', render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{r.type} · 提交人 {r.requester}</p></div> },
    { key: 'pri', title: '优先级', render: (r) => <StatusBadge value={r.priority} /> },
    { key: 'sla', title: 'SLA', render: (r) => <span className="font-mono text-xs">{r.slaHours}h</span> },
    { key: 'as', title: '处理人', render: (r) => r.assignee || <span className="text-muted-foreground">未分派</span> },
    { key: 'st', title: '状态', render: (r) => <StatusBadge value={r.status} /> },
    {
      key: 'op', title: '操作', render: (r) => {
        const f = reqFlow[r.status];
        return f ? <Button size="sm" variant="outline" onClick={() => { update('requests', r.id, { status: f.next, assignee: r.assignee || '当前用户' }); toast.success(`工单已${f.label}`); }}>{f.label}<ArrowRight className="ml-1 h-3.5 w-3.5" /></Button> : null;
      },
    },
  ];
  return (
    <div>
      <PageHeader eyebrow="服务响应" title="用户服务请求" desc="客户请求统一入口：受理 → 处理 → 客户确认 → 关闭，按优先级自动计算 SLA。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />提交服务请求</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="待受理" value={rows.filter((r) => r.status === '待受理').length} tone="warn" />
        <StatCard label="处理中" value={rows.filter((r) => r.status === '处理中').length} />
        <StatCard label="待客户确认" value={rows.filter((r) => r.status === '待确认').length} />
        <StatCard label="SLA 达成率" value="98.6%" tone="ok" hint="近 30 天" />
      </div>
      <Panel extra={<div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-between"><FilterChips options={['全部', '待受理', '处理中', '待确认', '已关闭']} value={status} onChange={setStatus} /><SearchBox value={q} onChange={setQ} placeholder="搜索工单" /></div>}>
        <DataTable columns={cols} rows={shown} empty="没有匹配的工单" />
      </Panel>
      <FormDialog open={creating} onOpenChange={setCreating} title="提交服务请求"
        fields={[
          { name: 'title', label: '请求标题' },
          { name: 'type', label: '请求类型', type: 'select', options: ['账号权限', '故障报修', '咨询', '数据操作', '网络策略'] },
          { name: 'priority', label: '优先级', type: 'select', options: ['中', '紧急', '高', '低'] },
          { name: 'requester', label: '提交人' },
        ]}
        onSubmit={(v) => { add('requests', { title: v.title, type: v.type as ServiceRequest['type'], priority: v.priority as ServiceRequest['priority'], requester: v.requester, assignee: '', status: '待受理', slaHours: { 紧急: 2, 高: 4, 中: 8, 低: 24 }[v.priority] ?? 8, createdAt: nowStr() }); toast.success('服务请求已提交'); }} />
    </div>
  );
}

const deliveryFlow: ResourceDelivery['status'][] = ['待审批', '资源编排', '交付中', '已交付'];
export function Delivery() {
  const { list, add, update } = useOps();
  const rows = list('deliveries');
  const [creating, setCreating] = useState(false);
  return (
    <div>
      <PageHeader eyebrow="服务响应" title="资源交付" desc="资源申请经审批后自动编排创建，交付完成即纳入监控与 CMDB。"
        actions={<Button onClick={() => setCreating(true)}><Plus className="mr-1 h-4 w-4" />申请资源</Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((d) => {
          const idx = deliveryFlow.indexOf(d.status);
          return (
            <Panel key={d.id}>
              <div className="flex items-center justify-between"><p className="eyebrow">{d.resource}</p><StatusBadge value={d.status} /></div>
              <h3 className="mt-2 font-semibold">{d.project}</h3>
              <p className="text-sm text-muted-foreground">{d.spec} × <span className="font-mono">{d.qty}</span></p>
              <ol className="mt-4 flex gap-1">
                {deliveryFlow.map((s, i) => (
                  <li key={s} className="flex-1">
                    <div className={cn('h-1.5 rounded-full', i <= idx ? 'bg-charcoal' : 'bg-muted')} />
                    <p className={cn('mt-1 text-[11px]', i <= idx ? 'text-foreground' : 'text-muted-foreground')}>{s}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{d.applicant} · {d.createdAt.slice(0, 10)}</span>
                {idx < 3 && <Button size="sm" variant="outline" onClick={() => {
                  const next = deliveryFlow[idx + 1];
                  update('deliveries', d.id, { status: next });
                  if (next === '已交付') add('assets', { name: `${d.project}-${d.resource}`, type: d.resource === '数据库实例' ? '数据库' : d.resource === '容器命名空间' ? '容器集群' : '主机', ip: `10.99.0.${Math.floor(Math.random() * 200) + 10}`, env: '生产', method: 'Agent', status: '在线', onboardedAt: nowStr().slice(0, 10) });
                  toast.success(next === '已交付' ? '资源已交付并自动纳管监控' : `已推进至「${next}」`);
                }}>{idx === 0 ? '审批通过' : '推进'}</Button>}
              </div>
            </Panel>
          );
        })}
      </div>
      <FormDialog open={creating} onOpenChange={setCreating} title="申请资源"
        fields={[
          { name: 'resource', label: '资源类型', type: 'select', options: ['云主机', '数据库实例', '存储卷', '负载均衡', '容器命名空间'] },
          { name: 'spec', label: '规格', placeholder: '如 8C16G / 200G SSD' },
          { name: 'qty', label: '数量', type: 'number', defaultValue: '1' },
          { name: 'project', label: '所属项目' },
        ]}
        onSubmit={(v) => { add('deliveries', { resource: v.resource as ResourceDelivery['resource'], spec: v.spec, qty: Number(v.qty) || 1, project: v.project, applicant: '当前用户', status: '待审批', createdAt: nowStr() }); toast.success('资源申请已提交'); }} />
    </div>
  );
}

