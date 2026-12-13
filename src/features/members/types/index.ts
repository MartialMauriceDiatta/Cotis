export type { MemberRow } from '@/core/database/types';

export interface MemberInput {
  firstName: string;
  lastName: string;
  phone?: string;
  note?: string;
  registeredAt?: string;
}

export interface MemberTotals {
  totalAll: number;
  totalMonth: number;
  count: number;
}
