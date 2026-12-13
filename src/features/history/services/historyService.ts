import type { ContributionWithMember, Db } from '@/core/database/types';
import type { Period } from '@/core/utils/dates';
import { listContributions } from '@/features/contributions/services/contributionService';

export interface HistoryResult {
  items: ContributionWithMember[];
  total: number;
  validCount: number;
}

export async function getHistory(
  db: Db,
  opts: { period?: Period; memberId?: string; includeCancelled?: boolean },
): Promise<HistoryResult> {
  const items = await listContributions(db, opts);
  const valid = items.filter((c) => c.status === 'valid');
  return { items, total: valid.reduce((s, c) => s + c.amount, 0), validCount: valid.length };
}
