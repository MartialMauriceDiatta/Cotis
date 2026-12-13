import { MONTHS_FR } from '../constants';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;

export function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function isValidDate(value: string): boolean {
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function isValidMonth(value: string): boolean {
  const m = MONTH_RE.exec(value);
  if (!m) return false;
  const mo = Number(m[2]);
  return mo >= 1 && mo <= 12;
}

export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): string {
  return toDateString(new Date());
}

export function currentMonth(): string {
  return today().slice(0, 7);
}

export function monthRange(month: string): { start: string; end: string } {
  if (!isValidMonth(month)) throw new Error('Mois invalide (format AAAA-MM).');
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${pad(last)}` };
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS_FR[m - 1]} ${y}`;
}

export function shortMonthLabel(month: string): string {
  const [, m] = month.split('-').map(Number);
  return MONTHS_FR[m - 1].slice(0, 3);
}

export function formatDateFr(date: string): string {
  const m = DATE_RE.exec(date.slice(0, 10));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : date;
}

export function formatDateTimeFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${formatDateFr(toDateString(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface Period {
  start: string;
  end: string;
}

export function validatePeriod(start: string, end: string): Period {
  if (!isValidDate(start) || !isValidDate(end)) throw new Error('Date invalide (format AAAA-MM-JJ).');
  if (start > end) throw new Error('La date de début doit précéder la date de fin.');
  return { start, end };
}

export function monthsBetween(startMonth: string, endMonth: string): string[] {
  const out: string[] = [];
  let cur = startMonth;
  while (cur <= endMonth && out.length < 600) {
    out.push(cur);
    cur = shiftMonth(cur, 1);
  }
  return out;
}
