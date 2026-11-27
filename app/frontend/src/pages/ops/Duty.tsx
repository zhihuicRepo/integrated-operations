import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Settings2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FilterChips, PageHeader, Panel, StatCard, StatusBadge } from '@/components/ops/common';
import { isEngineer, useOps } from '@/store/ops';
import { addDays, buildSchedule, dateStr, onDutyAt, shiftEnd, shiftFor, slotCoverage, type ShiftCell } from '@/lib/duty';
import type { DutyConfig } from '@/lib/types';
import { cn } from '@/lib/utils';

const WEEK = ['一', '二', '三', '四', '五', '六', '日'];
const weekStart = (d: Date) => {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return dateStr(x);
};

function PoolPicker({ label, all, value, onChange }: { label: string; all: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}（{value.length} 人，按选择顺序轮换）</Label>
      <div className="flex flex-wrap gap-1.5">
        {all.map((n) => {
          const on = value.includes(n);
          return (
            <button key={n} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== n) : [...value, n])}
              className={cn('h-8 rounded-full border px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-charcoal bg-charcoal text-white' : 'border-border hover:bg-muted')}>
              {on && <span className="mr-1 font-mono">{value.indexOf(n) + 1}</span>}{n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function RuleSwitch({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
      <span><span className="block text-sm font-medium">{label}</span><span className="text-xs text-muted-foreground">{desc}</span></span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

export default function DutySchedule() {
  const { state, setDutyConfig, setOverride } = useOps();
  const cfg = state.dutyConfig;
  const ov = state.dutyOverrides;
  const engineers = useMemo(() => state.accounts.filter((a) => a.status === '启用' && isEngineer(state, a)).map((a) => a.name), [state]);
  const [week, setWeek] = useState(0);
  const [draft, setDraft] = useState<DutyConfig | null>(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState<ShiftCell | null>(null);
  const [ep, setEp] = useState({ primary: '', backup: '', handover: '' });

  const now = new Date();
  const today = dateStr(now);
  const start = addDays(weekStart(now), week * 7);
  const grid = buildSchedule(cfg, ov, start, 7);
  const cells = grid.flat();
  const cur = onDutyAt(cfg, ov, now);
  const cover = slotCoverage(cfg.slots);

  const openCfg = () => { setDraft(JSON.parse(JSON.stringify(cfg)) as DutyConfig); setErr(''); };
  const saveCfg = () => {
    if (!draft) return;
    const names = draft.slots.map((s) => s.name.trim());
    if (!draft.slots.length) return setErr('至少需要一个班次');
    if (names.some((n) => !n)) return setErr('班次名称不能为空');
    if (new Set(names).size !== names.length) return setErr('班次名称不能重复');
    if (!draft.primaryPool.length) return setErr('请至少选择一名主值班工程师');
    if (!draft.backupPool.length) return setErr('请至少选择一名备岗工程师');
    if (!draft.startDate) return setErr('请设置轮换起始日期');
    setDutyConfig({ ...draft, slots: draft.slots.map((s) => ({ ...s, name: s.name.trim() })) });
    setDraft(null);
    toast.success('排班规则已保存，排班表已按新规则重新生成');
  };
  const patchSlot = (i: number, k: 'name' | 'start' | 'end', v: string) =>
    setDraft((d) => d && { ...d, slots: d.slots.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });

  const openEdit = (c: ShiftCell) => { setEdit(c); setEp({ primary: c.primary, backup: c.backup, handover: c.handover }); };
  const saveEdit = () => {
    if (!edit) return;
    if (ep.primary === ep.backup) { toast.error('主值班与备岗不能为同一人'); return; }
    const base = shiftFor(cfg, {}, edit.date, edit.slotIndex);
    const o = { primary: ep.primary !== base.primary ? ep.primary : undefined, backup: ep.backup !== base.backup ? ep.backup : undefined, handover: ep.handover.trim() || undefined };
    setOverride(edit.key, o.primary || o.backup || o.handover ? o : null);
    setEdit(null);
    toast.success('班次已更新');
  };

  const rules = [
    { k: '班次设置', v: cfg.slots.map((s) => `${s.name} ${s.start}-${s.end}`).join('；') },
    { k: '轮换方式', v: `${cfg.rotation}，自 ${cfg.startDate} 起` },
    { k: '主值班池', v: cfg.primaryPool.join('、') || '未配置' },
    { k: '备岗池', v: cfg.backupPool.join('、') || '未配置' },
    { k: '告警自动派单', v: cfg.autoAssignAlerts ? '开启：当班工程师默认接收所有客户的监控告警工单' : '关闭：告警需人工认领' },
    { k: '非值班无工单', v: cfg.offDutyNoTickets ? '开启：非值班时段工程师默认没有工单' : '关闭：非值班仍保留个人已认领工单' },
    { k: '交接班', v: cfg.handoverRequired ? '交班需填写交接记录' : '交接记录可选' },
    { k: '超时升级', v: `告警 ${cfg.escalateMinutes} 分钟未认领，标记超时并通知备岗` },
  ];

  return (
    <div>
      <PageHeader eyebrow="服务响应" title="值班排班" desc="班次、人员池、轮换方式和派单规则均可配置，排班表按规则自动生成，也可以按班次单独调整。"
        actions={<Button onClick={openCfg}><Settings2 className="mr-1 h-4 w-4" />配置排班规则</Button>} />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="当前主值班" value={<span className="font-sans text-2xl">{cur?.primary ?? '无'}</span>} hint={cur ? `${cur.slot.name} ${cur.slot.start}-${cur.slot.end}` : '当前时段未覆盖班次'} />
        <StatCard label="当前备岗" value={<span className="font-sans text-2xl">{cur?.backup ?? '无'}</span>} />
        <StatCard label="班次覆盖" value={`${Math.round(cover / 6) / 10}h`} tone={cover >= 1440 ? 'ok' : 'warn'} hint={cover >= 1440 ? '已覆盖 7×24' : '存在未覆盖时段'} />
        <StatCard label="本周手动调整" value={cells.filter((c) => c.overridden).length} />
      </div>

      <Panel title="当前排班规则" className="mb-4">
        <dl className="grid gap-x-6 gap-y-3 md:grid-cols-2 xl:grid-cols-4">
          {rules.map((r) => <div key={r.k}><dt className="eyebrow">{r.k}</dt><dd className="mt-0.5 text-sm">{r.v}</dd></div>)}
        </dl>
      </Panel>

      <Panel title={`排班表 · ${start} 至 ${addDays(start, 6)}`} extra={
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" aria-label="上一周" onClick={() => setWeek((w) => w - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          <Button size="sm" variant="outline" onClick={() => setWeek(0)}>本周</Button>
          <Button size="icon" variant="ghost" aria-label="下一周" onClick={() => setWeek((w) => w + 1)}><ChevronRight className="h-4 w-4" /></Button>
        </div>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] table-fixed text-sm">
            <thead>
              <tr>
                <th className="eyebrow w-28 px-2 py-2 text-left font-medium">班次</th>
                {grid.map((day, i) => (
                  <th key={day[0]?.date ?? i} className={cn('px-1 py-2 text-left font-medium', day[0]?.date === today && 'text-foreground')}>
                    <span className="eyebrow">周{WEEK[i]}</span>
                    <span className={cn('ml-1 font-mono text-xs', day[0]?.date === today && 'rounded bg-primary px-1 text-primary-foreground')}>{day[0]?.date.slice(5)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cfg.slots.map((slot, si) => (
                <tr key={slot.name}>
                  <td className="px-2 py-1.5 align-top"><p className="font-semibold">{slot.name}</p><p className="font-mono text-xs text-muted-foreground">{slot.start}-{slot.end}</p></td>
                  {grid.map((day) => {
                    const c = day[si];
                    const active = cur?.key === c.key;
                    const missing = cfg.handoverRequired && shiftEnd(c) < now && !c.handover;
                    return (
                      <td key={c.key} className="p-1 align-top">
                        <button type="button" onClick={() => openEdit(c)} aria-label={`编辑 ${c.date} ${slot.name}`}
                          className={cn('w-full rounded-xl border p-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', active ? 'border-charcoal bg-primary/50 hover:bg-primary/60' : 'border-border')}>
                          <p className="truncate font-semibold">{c.primary}</p>
                          <p className="truncate text-xs text-muted-foreground">备 {c.backup}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {active && <StatusBadge value="当班中" tone="dark" />}
                            {c.overridden && <StatusBadge value="已调整" tone="blue" />}
                            {c.handover ? <StatusBadge value="已交接" tone="green" /> : missing && <StatusBadge value="未交接" tone="red" />}
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">点击任一班次可调班、指定备岗或填写交接记录；调整只影响该班次，其他班次仍按规则轮换。</p>
      </Panel>

      <Panel title="本周交接班记录" className="mt-4">
        {cells.filter((c) => c.handover).length === 0 ? <p className="text-sm text-muted-foreground">本周暂无交接记录。</p> : (
          <ul className="divide-y divide-border/60">
            {cells.filter((c) => c.handover).map((c) => (
              <li key={c.key} className="py-3 text-sm"><span className="font-mono text-xs text-muted-foreground">{c.date} {c.slot.name} · {c.primary}</span><p className="mt-1">{c.handover}</p></li>
            ))}
          </ul>
        )}
      </Panel>

      <Dialog open={!!draft} onOpenChange={(v) => !v && setDraft(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl">
          <DialogHeader><DialogTitle>配置排班规则</DialogTitle></DialogHeader>
          {draft && (
            <div className="grid gap-5">
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>班次设置（覆盖 {Math.round(slotCoverage(draft.slots) / 6) / 10} 小时）</Label>
                  <Button size="sm" variant="outline" onClick={() => setDraft({ ...draft, slots: [...draft.slots, { name: `班次${draft.slots.length + 1}`, start: '00:00', end: '08:00' }] })}><Plus className="mr-1 h-3.5 w-3.5" />添加班次</Button>
                </div>
                {draft.slots.map((s, i) => (
                  <div key={i} className="grid grid-cols-[1fr_110px_110px_40px] items-center gap-2">
                    <Input aria-label="班次名称" value={s.name} onChange={(e) => patchSlot(i, 'name', e.target.value)} className="rounded-xl" />
                    <Input aria-label="开始时间" type="time" value={s.start} onChange={(e) => patchSlot(i, 'start', e.target.value)} className="rounded-xl font-mono" />
                    <Input aria-label="结束时间" type="time" value={s.end} onChange={(e) => patchSlot(i, 'end', e.target.value)} className="rounded-xl font-mono" />
                    <Button size="icon" variant="ghost" aria-label="删除班次" disabled={draft.slots.length <= 1} onClick={() => setDraft({ ...draft, slots: draft.slots.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">结束时间早于开始时间表示跨天班次，例如 20:00-08:00。</p>
              </div>
              <PoolPicker label="主值班人员池" all={engineers} value={draft.primaryPool} onChange={(v) => setDraft({ ...draft, primaryPool: v })} />
              <PoolPicker label="备岗人员池" all={engineers} value={draft.backupPool} onChange={(v) => setDraft({ ...draft, backupPool: v })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5"><Label>轮换方式</Label><FilterChips options={['按班轮换', '按天轮换', '按周轮换']} value={draft.rotation} onChange={(v) => setDraft({ ...draft, rotation: v as DutyConfig['rotation'] })} /></div>
                <div className="grid gap-1.5"><Label htmlFor="startDate">轮换起始日期</Label><Input id="startDate" type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} className="rounded-xl" /></div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <RuleSwitch label="告警自动派单" desc="当班主值班默认接收所有客户的监控告警工单" checked={draft.autoAssignAlerts} onChange={(v) => setDraft({ ...draft, autoAssignAlerts: v })} />
                <RuleSwitch label="非值班无工单" desc="非值班时段工程师默认没有工单" checked={draft.offDutyNoTickets} onChange={(v) => setDraft({ ...draft, offDutyNoTickets: v })} />
                <RuleSwitch label="交接班必填" desc="交班时必须填写交接记录" checked={draft.handoverRequired} onChange={(v) => setDraft({ ...draft, handoverRequired: v })} />
                <div className="grid gap-1.5 rounded-xl border border-border p-3">
                  <Label htmlFor="esc">告警超时升级（分钟）</Label>
                  <Input id="esc" type="number" min={1} value={draft.escalateMinutes} onChange={(e) => setDraft({ ...draft, escalateMinutes: Math.max(1, Number(e.target.value) || 1) })} className="rounded-xl" />
                </div>
              </div>
              {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            </div>
          )}
          <DialogFooter><Button variant="ghost" onClick={() => setDraft(null)}>取消</Button><Button onClick={saveCfg}>保存规则</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader><DialogTitle>调整班次 · {edit?.date} {edit?.slot.name}</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            {(['primary', 'backup'] as const).map((k) => (
              <div key={k} className="grid gap-1.5">
                <Label>{k === 'primary' ? '主值班' : '备岗'}</Label>
                <Select value={ep[k]} onValueChange={(v) => setEp((s) => ({ ...s, [k]: v }))}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{engineers.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            <div className="grid gap-1.5">
              <Label htmlFor="handover">交接记录</Label>
              <Textarea id="handover" value={ep.handover} onChange={(e) => setEp((s) => ({ ...s, handover: e.target.value }))} placeholder="未结事项、需关注的告警与变更…" className="min-h-24 rounded-xl" />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="ghost" disabled={!edit?.overridden && !edit?.handover} onClick={() => { if (edit) setOverride(edit.key, null); setEdit(null); toast.success('已恢复为规则排班'); }}>恢复规则排班</Button>
            <div className="flex gap-2"><Button variant="ghost" onClick={() => setEdit(null)}>取消</Button><Button onClick={saveEdit}>保存</Button></div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
