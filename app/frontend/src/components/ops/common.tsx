import { useEffect, useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export function PageHeader({ eyebrow, title, desc, actions }: { eyebrow: string; title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, extra, children, className }: { title?: string; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-border/70 bg-card p-5 shadow-sm', className)}>
      {(title || extra) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'danger' | 'warn' | 'ok' }) {
  const toneCls = tone === 'danger' ? 'text-red-600' : tone === 'warn' ? 'text-amber-600' : tone === 'ok' ? 'text-green-700' : '';
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
      <p className="eyebrow">{label}</p>
      <p className={cn('mt-2 font-mono text-3xl font-bold', toneCls)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const toneMap: Record<string, string> = {
  red: 'bg-red-50 text-red-700 border-red-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  green: 'bg-green-50 text-green-800 border-green-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  gray: 'bg-muted text-muted-foreground border-border',
  dark: 'bg-charcoal text-white border-charcoal',
};

const statusTone: Record<string, keyof typeof toneMap> = {
  P1: 'red', 紧急: 'red', 高: 'red', 失败: 'red', 离线: 'red', 未处理: 'red', 待整改: 'red',
  P2: 'amber', 重要: 'amber', 中: 'amber', 待审批: 'amber', 待受理: 'amber', 已认领: 'amber', 整改中: 'amber', 待评估: 'amber', 处理中: 'amber', 待确认: 'blue',
  P3: 'blue', 发布中: 'blue', 执行中: 'blue', 安装中: 'blue', 接入中: 'blue', 资源编排: 'blue', 交付中: 'blue', 待发布: 'blue', 已排期: 'blue', 已通过: 'blue',
  P4: 'gray', 一般: 'gray', 低: 'gray', 待执行: 'gray', 已豁免: 'gray', 已驳回: 'gray', 已回滚: 'gray', 已关闭: 'gray',
  成功: 'green', 在线: 'green', 已恢复: 'green', 已完成: 'green', 已整改: 'green', 已生效: 'green', 已交付: 'green',
};

export function StatusBadge({ value, tone }: { value: string; tone?: keyof typeof toneMap }) {
  return (
    <Badge variant="outline" className={cn('whitespace-nowrap rounded-full px-2.5 font-medium', toneMap[tone ?? statusTone[value] ?? 'gray'])}>
      {value}
    </Badge>
  );
}

export interface Column<T> {
  key: string;
  title: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T extends { id: string }>({ columns, rows, empty = '暂无数据', onRowClick }: { columns: Column<T>[]; rows: T[]; empty?: string; onRowClick?: (row: T) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            {columns.map((c) => (
              <th key={c.key} className={cn('eyebrow px-3 py-2.5 font-medium', c.className)}>{c.title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="px-3 py-10 text-center text-muted-foreground">{empty}</td></tr>
          )}
          {rows.map((r) => (
            <tr
              key={r.id}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              className={cn('border-b border-border/60 transition-colors duration-200 last:border-0 hover:bg-muted/60', onRowClick && 'cursor-pointer')}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn('px-3 py-3 align-middle', c.className)}>{c.render(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'textarea';
  options?: string[];
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
}

export function FormDialog({
  open, onOpenChange, title, desc, fields, submitText = '提交', onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  desc?: string;
  fields: FieldDef[];
  submitText?: string;
  onSubmit: (values: Record<string, string>) => void;
}) {
  const init = () => Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? (f.type === 'select' ? f.options?.[0] ?? '' : '')]));
  const [values, setValues] = useState<Record<string, string>>(init);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setValues(init()); setError(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleOpen = (v: boolean) => {
    if (v) { setValues(init()); setError(''); }
    onOpenChange(v);
  };

  const submit = () => {
    const missing = fields.find((f) => f.required !== false && !values[f.name]?.trim());
    if (missing) { setError(`请填写「${missing.label}」`); return; }
    onSubmit(values);
    onOpenChange(false);
    setValues(init());
    setError('');
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {desc && <DialogDescription>{desc}</DialogDescription>}
        </DialogHeader>
        <div className="grid gap-4 py-2">
          {fields.map((f) => (
            <div key={f.name} className="grid gap-1.5">
              <Label htmlFor={f.name}>{f.label}</Label>
              {f.type === 'select' ? (
                <Select value={values[f.name]} onValueChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}>
                  <SelectTrigger id={f.name} className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{f.options?.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              ) : f.type === 'textarea' ? (
                <Textarea id={f.name} className="rounded-xl" placeholder={f.placeholder} value={values[f.name] ?? ''} onChange={(e) => setValues((s) => ({ ...s, [f.name]: e.target.value }))} />
              ) : (
                <Input id={f.name} type={f.type === 'number' ? 'number' : 'text'} className="rounded-xl" placeholder={f.placeholder} value={values[f.name] ?? ''} onChange={(e) => setValues((s) => ({ ...s, [f.name]: e.target.value }))} />
              )}
            </div>
          ))}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>取消</Button>
          <Button onClick={submit}>{submitText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SearchBox({ value, onChange, placeholder = '搜索…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <Input aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 w-full rounded-xl sm:w-56" />;
}

export function FilterChips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={cn(
            'h-8 rounded-full border px-3 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            value === o ? 'border-charcoal bg-charcoal text-white' : 'border-border bg-card text-foreground hover:bg-muted',
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Progress2({ value, tone = 'dark' }: { value: number; tone?: 'dark' | 'warn' | 'danger' | 'ok' }) {
  const c = tone === 'danger' ? 'bg-red-500' : tone === 'warn' ? 'bg-amber-500' : tone === 'ok' ? 'bg-green-600' : 'bg-charcoal';
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className={cn('h-full rounded-full transition-all duration-500', c)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
