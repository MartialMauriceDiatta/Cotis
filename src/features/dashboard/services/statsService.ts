import type { ContributionWithMember, Db, MemberRow } from '@/core/database/types';
import type { Period } from '@/core/utils/dates';
import { monthRange, shiftMonth } from '@/core/utils/dates';
import { listContributions } from '@/features/contributions/services/contributionService';
import type { MemberTotals } from '@/features/members/types';

export interface MonthPoint {
  month: string;
  total: number;
}

export interface DashboardStats {
  month: string;
  totalCollected: number;
  activeMembers: number;
  contributorsCount: number;
  contributionsCount: number;
  averagePerContributor: number;
  evolution: MonthPoint[];
  recent: ContributionWithMember[];
}

export async function totalForPeriod(db: Db, period: Period): Promise<number> {
  const r = await db.first<{ t: number | null }>(
    "SELECT SUM(amount) AS t FROM contributions WHERE status='valid' AND payment_date >= ? AND payment_date <= ?",
    [period.start, period.end],
  );
  return r?.t ?? 0;
}

export async function getDashboardStats(db: Db, month: string, evolutionMonths = 6): Promise<DashboardStats> {
  const range = monthRange(month);
  const agg = await db.first<{ total: number | null; contributors: number; n: number }>(
    `SELECT SUM(amount) AS total, COUNT(DISTINCT member_id) AS contributors, COUNT(*) AS n
     FROM contributions WHERE status='valid' AND payment_date >= ? AND payment_date <= ?`,
    [range.start, range.end],
  );
  const active = await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM members WHERE status='active'");
  const total = agg?.total ?? 0;
  const contributors = agg?.contributors ?? 0;

  const evolution: MonthPoint[] = [];
  for (let i = evolutionMonths - 1; i >= 0; i--) {
    const m = shiftMonth(month, -i);
    evolution.push({ month: m, total: await totalForPeriod(db, monthRange(m)) });
  }

  return {
    month,
    totalCollected: total,
    activeMembers: active?.n ?? 0,
    contributorsCount: contributors,
    contributionsCount: agg?.n ?? 0,
    averagePerContributor: contributors > 0 ? Math.round(total / contributors) : 0,
    evolution,
    recent: await listContributions(db, { limit: 5 }),
  };
}

export async function getMemberTotals(db: Db, memberId: string, month: string): Promise<MemberTotals> {
  const range = monthRange(month);
  const all = await db.first<{ t: number | null; n: number }>(
    "SELECT SUM(amount) AS t, COUNT(*) AS n FROM contributions WHERE status='valid' AND member_id = ?",
    [memberId],
  );
  const m = await db.first<{ t: number | null }>(
    "SELECT SUM(amount) AS t FROM contributions WHERE status='valid' AND member_id = ? AND payment_date >= ? AND payment_date <= ?",
    [memberId, range.start, range.end],
  );
  return { totalAll: all?.t ?? 0, count: all?.n ?? 0, totalMonth: m?.t ?? 0 };
}

export async function getMembersWithoutContribution(db: Db, period: Period): Promise<MemberRow[]> {
  return db.all<MemberRow>(
    `SELECT * FROM members m
     WHERE m.status='active' AND m.registered_at <= ?
       AND NOT EXISTS (
         SELECT 1 FROM contributions c
         WHERE c.member_id = m.id AND c.status='valid' AND c.payment_date >= ? AND c.payment_date <= ?
       )
     ORDER BY lower(m.last_name), lower(m.first_name)`,
    [period.end, period.start, period.end],
  );
}
