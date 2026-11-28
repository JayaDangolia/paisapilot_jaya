import { BudgetCategory, BudgetCategoryId, TransactionRecord } from '../types';

export interface CategoryBudgetSummary {
  category: BudgetCategory;
  spent: number;
  remaining: number;
  percentUsed: number;
  status: 'healthy' | 'near_limit' | 'overspent';
  overspentBy: number;
}

export interface BudgetOverview {
  totalAllocated: number;
  totalIncome: number;
  unallocatedOrExcess: number;
  isAllocationValid: boolean;
  discretionaryAllocated: number;
  discretionarySpent: number;
  availableDiscretionaryBalance: number;
  isOverspentOverall: boolean;
  overspentAmount: number;
  remainingDaysInCycle: number;
  dailySafeToSpend: number;
  dailyBeforeEssentialsReserve: number;
  upcomingCommittedEssentials: number;
  freeToSpendAfterUpcoming: number;
  dailyAfterUpcomingReserve: number;
  protectedSavingsAllocated: number;
  fixedExpensesAllocated: number;
  fixedExpensesSpent: number;
  categorySummaries: CategoryBudgetSummary[];
  discretionarySummaries: CategoryBudgetSummary[];
}

export function isSameBillingMonth(isoDate: string, referenceDate = new Date()): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === referenceDate.getFullYear() &&
    d.getMonth() === referenceDate.getMonth()
  );
}

export function getRemainingDaysInCycle(salaryDate: number, referenceDate = new Date()): number {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const todayDay = referenceDate.getDate();

  const clampedSalaryDay = Math.max(1, Math.min(28, salaryDate));
  if (todayDay === clampedSalaryDay) {
    return 0;
  }

  let nextSalaryDate: Date;
  if (todayDay < clampedSalaryDay) {
    nextSalaryDate = new Date(year, month, clampedSalaryDay);
  } else {
    nextSalaryDate = new Date(year, month + 1, clampedSalaryDay);
  }

  const todayMidnight = new Date(year, month, todayDay);
  const diffDays = Math.round(
    (nextSalaryDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.max(0, diffDays);
}

export function computeBudgetOverview(params: {
  monthlyIncome: number;
  salaryDate: number;
  categories: BudgetCategory[];
  transactions: TransactionRecord[];
  cycleDaysOverride?: number | null;
  upcomingEssentialsEstimate?: number;
}): BudgetOverview {
  const referenceDate = new Date();
  const currentCycleConfirmed = params.transactions.filter(
    (t) => t.status === 'confirmed' && isSameBillingMonth(t.date, referenceDate)
  );
  const spentByCategory = new Map<BudgetCategoryId, number>();

  for (const tx of currentCycleConfirmed) {
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) ?? 0) + tx.amountPaid);
  }

  const categorySummaries: CategoryBudgetSummary[] = params.categories.map((category) => {
    const spent = spentByCategory.get(category.id) ?? 0;
    const remaining = category.allocated - spent;
    const percentUsed =
      category.allocated > 0 ? Math.min(999, Math.round((spent / category.allocated) * 100)) : 0;
    const overspentBy = remaining < 0 ? Math.abs(remaining) : 0;
    let status: CategoryBudgetSummary['status'] = 'healthy';
    if (remaining < 0) {
      status = 'overspent';
    } else if (percentUsed >= category.alertThresholdPct) {
      status = 'near_limit';
    }
    return {
      category,
      spent,
      remaining,
      percentUsed,
      status,
      overspentBy,
    };
  });

  const totalAllocated = params.categories.reduce((s, c) => s + c.allocated, 0);
  const unallocatedOrExcess = params.monthlyIncome - totalAllocated;
  const isAllocationValid = totalAllocated <= params.monthlyIncome && totalAllocated >= 0;

  const discretionarySummaries = categorySummaries.filter(
    (s) => s.category.type === 'discretionary'
  );
  const discretionaryAllocated = discretionarySummaries.reduce(
    (s, c) => s + c.category.allocated,
    0
  );
  const discretionarySpent = discretionarySummaries.reduce((s, c) => s + c.spent, 0);
  const rawDiscretionaryRemaining = discretionaryAllocated - discretionarySpent;

  const isOverspentOverall = rawDiscretionaryRemaining < 0;
  const overspentAmount = isOverspentOverall ? Math.abs(rawDiscretionaryRemaining) : 0;
  const availableDiscretionaryBalance = Math.max(0, rawDiscretionaryRemaining);

  const remainingDaysInCycle =
    typeof params.cycleDaysOverride === 'number'
      ? Math.max(0, params.cycleDaysOverride)
      : getRemainingDaysInCycle(params.salaryDate, referenceDate);

  let dailyBeforeEssentialsReserve = 0;
  if (!isOverspentOverall && availableDiscretionaryBalance > 0) {
    dailyBeforeEssentialsReserve =
      remainingDaysInCycle > 0
        ? Math.floor(availableDiscretionaryBalance / remainingDaysInCycle)
        : availableDiscretionaryBalance;
  }

  // Check if recurring essentials order has already been placed this month
  const hasEssentialsThisCycle = currentCycleConfirmed.some(
    (t) => t.isEssentialsOrder
  );
  const grocRemaining = Math.max(
    0,
    categorySummaries.find((c) => c.category.id === 'groceries')?.remaining ?? 0
  );
  const upcomingCommittedEssentials =
    !hasEssentialsThisCycle && (params.upcomingEssentialsEstimate ?? 0) > 0
      ? Math.min(grocRemaining, params.upcomingEssentialsEstimate ?? 0)
      : 0;

  const freeToSpendAfterUpcoming = Math.max(
    0,
    availableDiscretionaryBalance - upcomingCommittedEssentials
  );
  const dailyAfterUpcomingReserve =
    !isOverspentOverall && freeToSpendAfterUpcoming > 0
      ? remainingDaysInCycle > 0
        ? Math.floor(freeToSpendAfterUpcoming / remainingDaysInCycle)
        : freeToSpendAfterUpcoming
      : 0;

  // Primary daily safe-to-spend figure accounts for upcoming essential expense reservations
  const dailySafeToSpend = dailyAfterUpcomingReserve;

  const protectedSavingsAllocated = categorySummaries
    .filter((s) => s.category.type === 'savings')
    .reduce((s, c) => s + c.category.allocated, 0);

  const fixedExpensesAllocated = categorySummaries
    .filter((s) => s.category.type === 'fixed')
    .reduce((s, c) => s + c.category.allocated, 0);

  const fixedExpensesSpent = categorySummaries
    .filter((s) => s.category.type === 'fixed')
    .reduce((s, c) => s + c.spent, 0);

  return {
    totalAllocated,
    totalIncome: params.monthlyIncome,
    unallocatedOrExcess,
    isAllocationValid,
    discretionaryAllocated,
    discretionarySpent,
    availableDiscretionaryBalance,
    isOverspentOverall,
    overspentAmount,
    remainingDaysInCycle,
    dailySafeToSpend,
    dailyBeforeEssentialsReserve,
    upcomingCommittedEssentials,
    freeToSpendAfterUpcoming,
    dailyAfterUpcomingReserve,
    protectedSavingsAllocated,
    fixedExpensesAllocated,
    fixedExpensesSpent,
    categorySummaries,
    discretionarySummaries,
  };
}
