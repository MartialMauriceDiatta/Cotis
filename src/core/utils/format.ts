import { CURRENCY_LABEL } from '../constants';

export function formatAmount(amount: number): string {
  const s = String(Math.round(amount));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
}

export function formatMoney(amount: number): string {
  return `${formatAmount(amount)} ${CURRENCY_LABEL}`;
}

export function fullName(m: { first_name: string; last_name: string }): string {
  return `${m.first_name} ${m.last_name}`.trim();
}

export function initials(m: { first_name: string; last_name: string }): string {
  return `${m.first_name.charAt(0)}${m.last_name.charAt(0)}`.toUpperCase();
}

export function parseAmount(input: string): number {
  const cleaned = input.replace(/[\s\u202F\u00A0]/g, '');
  if (!/^\d+$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
