import type { DutyConfig, DutyOverride, DutySlot } from '@/lib/types';

export interface ShiftCell {
  key: string;
  date: string;
  slotIndex: number;
  slot: DutySlot;
  primary: string;
  backup: string;
  handover: string;
  overridden: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const mod = (n: number, m: number) => ((n % m) + m) % m;

export const dateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

const diffDays = (a: string, b: string) =>
  Math.round((new Date(`${a}T00:00:00`).getTime() - new Date(`${b}T00:00:00`).getTime()) / 86400000);

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const shiftKey = (date: string, slotName: string) => `${date}|${slotName}`;

export function shiftFor(cfg: DutyConfig, ov: Record<string, DutyOverride>, date: string, slotIndex: number): ShiftCell {
  const slot = cfg.slots[slotIndex];
  const d = diffDays(date, cfg.startDate);
  const slots = Math.max(1, cfg.slots.length);
  const idx = cfg.rotation === '按班轮换' ? d * slots + slotIndex : cfg.rotation === '按天轮换' ? d + slotIndex : Math.floor(d / 7) + slotIndex;
  const pick = (pool: string[]) => (pool.length ? pool[mod(idx, pool.length)] : '未配置');
  const key = shiftKey(date, slot.name);
  const o = ov[key] ?? {};
  return {
    key, date, slotIndex, slot,
    primary: o.primary || pick(cfg.primaryPool),
    backup: o.backup || pick(cfg.backupPool),
    handover: o.handover ?? '',
    overridden: Boolean(o.primary || o.backup),
  };
}

export function buildSchedule(cfg: DutyConfig, ov: Record<string, DutyOverride>, start: string, days: number) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    return cfg.slots.map((_, j) => shiftFor(cfg, ov, date, j));
  });
}

export function onDutyAt(cfg: DutyConfig, ov: Record<string, DutyOverride>, now: Date): ShiftCell | null {
  const today = dateStr(now);
  const m = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < cfg.slots.length; i++) {
    const s = toMin(cfg.slots[i].start);
    const e = toMin(cfg.slots[i].end);
    if (s < e) {
      if (m >= s && m < e) return shiftFor(cfg, ov, today, i);
    } else {
      if (m >= s) return shiftFor(cfg, ov, today, i);
      if (m < e) return shiftFor(cfg, ov, addDays(today, -1), i);
    }
  }
  return null;
}

export const shiftStart = (c: ShiftCell) => new Date(`${c.date}T${c.slot.start}:00`);
export function shiftEnd(c: ShiftCell) {
  const endDate = toMin(c.slot.end) <= toMin(c.slot.start) ? addDays(c.date, 1) : c.date;
  return new Date(`${endDate}T${c.slot.end}:00`);
}

export function nextShiftOf(cfg: DutyConfig, ov: Record<string, DutyOverride>, name: string, from: Date, days = 14) {
  const cells = buildSchedule(cfg, ov, addDays(dateStr(from), -1), days).flat();
  return cells.find((c) => shiftStart(c) > from && (c.primary === name || c.backup === name)) ?? null;
}

export const parseTime = (t: string) => new Date(`${t.replace(' ', 'T')}:00`);

export function autoAssignee(cfg: DutyConfig, ov: Record<string, DutyOverride>, now: Date) {
  return cfg.autoAssignAlerts ? onDutyAt(cfg, ov, now)?.primary ?? '' : '';
}

export function slotCoverage(slots: DutySlot[]) {
  return slots.reduce((n, s) => {
    const a = toMin(s.start);
    const b = toMin(s.end);
    return n + (b > a ? b - a : 1440 - a + b);
  }, 0);
}
