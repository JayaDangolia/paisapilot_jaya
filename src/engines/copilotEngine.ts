import { BudgetOverview } from './budgetEngine';
import { BasketStrategyResult } from './pricingEngine';
import { calculateWealthProjection } from './wealthEngine';
import { SavingsGoal, TransactionRecord, UserProfile } from '../types';
import { formatINR } from '../utils/format';

export interface CopilotContext {
  profile: UserProfile;
  budget: BudgetOverview;
  recommendedBasket: BasketStrategyResult | null;
  transactions: TransactionRecord[];
  goals: SavingsGoal[];
  realisedSavingsThisMonth: number;
}

export interface CopilotAnswer {
  answer: string;
  highlights: { label: string; value: string }[];
  actionLabel?: string;
  actionRoute?: string;
}

export function answerCopilotQuestion(
  query: string,
  ctx: CopilotContext
): CopilotAnswer {
  const q = query.toLowerCase().trim();

  // 0. Offline / Scan & Pay QR spending check
  if (q.includes('offline') || q.includes('scan') || q.includes('qr')) {
    const offlineTxs = ctx.transactions.filter(
      (t) => t.status === 'confirmed' && t.paymentChannel === 'offline_qr'
    );
    const offlineTotal = offlineTxs.reduce((s, t) => s + t.amountPaid, 0);
    if (offlineTxs.length === 0) {
      return {
        answer: `You haven't recorded any offline Scan & Pay QR transactions yet this cycle. Use Scan & Pay in the center tab to preview budget impact before paying any UPI merchant.`,
        highlights: [
          { label: 'Offline QR orders', value: '0' },
          { label: 'Offline spent', value: '₹0' },
          { label: 'Daily allowance', value: formatINR(ctx.budget.dailySafeToSpend) },
        ],
        actionLabel: 'Open Scan & Pay',
        actionRoute: '/scan',
      };
    }
    return {
      answer: `You have spent ${formatINR(offlineTotal)} across ${offlineTxs.length} offline Scan & Pay ${offlineTxs.length === 1 ? 'payment' : 'payments'} this cycle. Ordinary QR payments deduct directly from your category budget without inflating savings.`,
      highlights: [
        { label: 'Offline QR payments', value: String(offlineTxs.length) },
        { label: 'Offline spent', value: formatINR(offlineTotal) },
        { label: 'Available balance', value: formatINR(ctx.budget.availableDiscretionaryBalance) },
      ],
      actionLabel: 'View transactions',
      actionRoute: '/transactions',
    };
  }

  // 1. Daily allowance / how much can I spend today?
  if (q.includes('today') || q.includes('daily') || q.includes('spend')) {
    if (ctx.budget.isOverspentOverall) {
      return {
        answer: `Your discretionary budgets are currently overspent by ${formatINR(ctx.budget.overspentAmount)}. Daily safe-to-spend is ₹0 until you reallocate funds or reduce expenses. Protected savings (${formatINR(ctx.budget.protectedSavingsAllocated)}) remain untouched.`,
        highlights: [
          { label: 'Overspent by', value: formatINR(ctx.budget.overspentAmount) },
          { label: 'Daily allowance', value: '₹0' },
          { label: 'Days left in cycle', value: `${ctx.budget.remainingDaysInCycle} days` },
        ],
        actionLabel: 'Rebalance budget',
        actionRoute: '/budget',
      };
    }

    const dayLabel =
      ctx.budget.remainingDaysInCycle === 0
        ? 'final day of your cycle'
        : `${ctx.budget.remainingDaysInCycle} days remaining in this cycle`;

    const reserveNote =
      ctx.budget.upcomingCommittedEssentials > 0
        ? ` After reserving ${formatINR(ctx.budget.upcomingCommittedEssentials)} for your upcoming Monthly Essentials, truly discretionary balance is ${formatINR(ctx.budget.freeToSpendAfterUpcoming)} (${formatINR(ctx.budget.dailySafeToSpend)}/day; ${formatINR(ctx.budget.dailyBeforeEssentialsReserve)}/day before reserve).`
        : '';

    return {
      answer: `You can safely spend ${formatINR(ctx.budget.dailySafeToSpend)} per day across the ${dayLabel}.${reserveNote}`,
      highlights: [
        { label: 'Daily safe-to-spend', value: formatINR(ctx.budget.dailySafeToSpend) },
        { label: 'Truly discretionary', value: formatINR(ctx.budget.freeToSpendAfterUpcoming) },
        { label: 'Cycle remaining', value: `${ctx.budget.remainingDaysInCycle} days` },
      ],
      actionLabel: 'View category budgets',
      actionRoute: '/budget',
    };
  }

  // 2. Affordability check for grocery basket
  if (q.includes('afford') || q.includes('basket') || q.includes('grocer')) {
    const groc = ctx.budget.categorySummaries.find((c) => c.category.id === 'groceries');
    const grocRemaining = groc ? groc.remaining : 0;
    const basketCost = ctx.recommendedBasket?.finalPayable ?? 4200;
    const usualCost = ctx.recommendedBasket?.usualTotal ?? 5000;
    const savings = Math.max(0, usualCost - basketCost);
    const afterBasket = grocRemaining - basketCost;

    if (q.includes('reduce') || q.includes('save on')) {
      return {
        answer: `Your usual monthly essentials basket costs ${formatINR(usualCost)}. Switching to the recommended single-platform ${ctx.recommendedBasket?.merchantLegs[0]?.merchantId === 'bigbasket' ? 'BigBasket' : 'optimised'} basket reduces item prices to ${formatINR(ctx.recommendedBasket?.itemsTotal ?? 4350)}, and applying ${ctx.recommendedBasket?.bestPaymentMethodName ?? 'HDFC Credit'} saves another ${formatINR(ctx.recommendedBasket?.instantDiscount ?? 150)} instantly—bringing your final bill to ${formatINR(basketCost)} (${formatINR(savings)} saved).`,
        highlights: [
          { label: 'Usual cost', value: formatINR(usualCost) },
          { label: 'Optimised net cost', value: formatINR(basketCost) },
          { label: 'Total savings', value: formatINR(savings) },
        ],
        actionLabel: 'Optimise monthly basket',
        actionRoute: '/essentials',
      };
    }

    if (afterBasket >= 0) {
      return {
        answer: `Yes, you can comfortably afford your optimised monthly basket (${formatINR(basketCost)}). Your Groceries budget currently has ${formatINR(grocRemaining)} remaining, so after checkout you will still have ${formatINR(afterBasket)} left in Groceries while saving ${formatINR(savings)} against your usual ${formatINR(usualCost)} spend.`,
        highlights: [
          { label: 'Grocery remaining', value: formatINR(grocRemaining) },
          { label: 'Optimised basket', value: formatINR(basketCost) },
          { label: 'Left after order', value: formatINR(afterBasket) },
        ],
        actionLabel: 'Open Essentials Optimiser',
        actionRoute: '/essentials',
      };
    }

    return {
      answer: `Your optimised basket (${formatINR(basketCost)}) exceeds your current remaining Grocery budget (${formatINR(grocRemaining)}) by ${formatINR(Math.abs(afterBasket))}. Consider reallocating unused funds from another category before checkout.`,
      highlights: [
        { label: 'Grocery remaining', value: formatINR(grocRemaining) },
        { label: 'Basket payable', value: formatINR(basketCost) },
        { label: 'Shortfall', value: formatINR(Math.abs(afterBasket)) },
      ],
      actionLabel: 'Reallocate budget',
      actionRoute: '/budget',
    };
  }

  // 3. Payment method recommendation
  if (q.includes('payment') || q.includes('card') || q.includes('upi') || q.includes('offer')) {
    const rec = ctx.recommendedBasket;
    if (rec) {
      return {
        answer: `For your current monthly essentials basket (${formatINR(rec.itemsTotal)}), ${rec.bestPaymentMethodName} delivers the strongest instant savings of ${formatINR(rec.instantDiscount)} (reducing checkout to ${formatINR(rec.finalPayable)}). Remember: instant discounts reduce cash outflow immediately, whereas deferred cashback (like SBI Cashback 5%) only credits in a future statement.`,
        highlights: [
          { label: 'Best payment method', value: rec.bestPaymentMethodName },
          { label: 'Instant discount', value: formatINR(rec.instantDiscount) },
          { label: 'Final payable', value: formatINR(rec.finalPayable) },
        ],
        actionLabel: 'Inspect payment offers',
        actionRoute: '/offers',
      };
    }
  }

  // 4. Overspending check
  if (q.includes('overspend') || q.includes('over budget') || q.includes('exceed')) {
    const overspent = ctx.budget.categorySummaries.filter((c) => c.status === 'overspent');
    const nearLimit = ctx.budget.categorySummaries.filter((c) => c.status === 'near_limit');

    if (overspent.length > 0) {
      const list = overspent
        .map((c) => `${c.category.name} (over by ${formatINR(c.overspentBy)})`)
        .join(', ');
      return {
        answer: `You have exceeded allocations in ${overspent.length} ${overspent.length === 1 ? 'category' : 'categories'}: ${list}. You can reallocate unused money from categories with remaining headroom.`,
        highlights: overspent.slice(0, 3).map((c) => ({
          label: c.category.name,
          value: `-${formatINR(c.overspentBy)}`,
        })),
        actionLabel: 'Manage budgets',
        actionRoute: '/budget',
      };
    }

    if (nearLimit.length > 0) {
      const top = nearLimit[0];
      return {
        answer: `No categories are overspent right now. However, ${top.category.name} has used ${top.percentUsed}% of its ${formatINR(top.category.allocated)} limit (${formatINR(top.remaining)} left).`,
        highlights: [
          { label: 'Overspent categories', value: '0' },
          { label: `${top.category.name} used`, value: `${top.percentUsed}%` },
          { label: 'Remaining', value: formatINR(top.remaining) },
        ],
        actionLabel: 'Review budgets',
        actionRoute: '/budget',
      };
    }

    return {
      answer: `You haven't overspent in any category this month! All discretionary categories are within target, leaving ${formatINR(ctx.budget.availableDiscretionaryBalance)} available to spend safely.`,
      highlights: [
        { label: 'Overspent categories', value: '0' },
        { label: 'Discretionary left', value: formatINR(ctx.budget.availableDiscretionaryBalance) },
        { label: 'Saved this month', value: formatINR(ctx.realisedSavingsThisMonth) },
      ],
      actionLabel: 'Open Budget Manager',
      actionRoute: '/budget',
    };
  }

  // 5. Wealth / saving X every month
  const amountMatch = q.match(/₹?\s*(\d[\d,]*)/);
  if (
    q.includes('save') ||
    q.includes('wealth') ||
    q.includes('invest') ||
    q.includes('sip') ||
    q.includes('happens if')
  ) {
    const monthly = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : 800;
    const proj10 = calculateWealthProjection(monthly, 10, 10);
    const proj0 = calculateWealthProjection(monthly, 10, 0);
    return {
      answer: `Saving ${formatINR(monthly)} every month contributes ${formatINR(proj0.totalContributed)} over 10 years before any returns. In a hypothetical 10% p.a. compounding illustration, that same monthly saving illustrates a future value of ${formatINR(proj10.futureValue)} (${formatINR(proj10.potentialGrowth)} hypothetical growth—not guaranteed).`,
      highlights: [
        { label: 'Monthly saving', value: formatINR(monthly) },
        { label: '10-yr principal (0%)', value: formatINR(proj0.totalContributed) },
        { label: '10-yr @ 10% (hypothetical)', value: formatINR(proj10.futureValue) },
      ],
      actionLabel: 'Open Wealth Simulator',
      actionRoute: '/wealth',
    };
  }

  // Default contextual overview
  return {
    answer: `Hi ${ctx.profile.name.split(' ')[0]} — you currently have ${formatINR(ctx.budget.availableDiscretionaryBalance)} remaining in monthly discretionary budgets (${formatINR(ctx.budget.dailySafeToSpend)}/day across ${ctx.budget.remainingDaysInCycle} days) and ${formatINR(ctx.realisedSavingsThisMonth)} in realised savings this month. Ask me about daily spend, grocery affordability, card offers, overspending, or long-term SIP projections.`,
    highlights: [
      { label: 'Available balance', value: formatINR(ctx.budget.availableDiscretionaryBalance) },
      { label: 'Daily allowance', value: formatINR(ctx.budget.dailySafeToSpend) },
      { label: 'Saved this month', value: formatINR(ctx.realisedSavingsThisMonth) },
    ],
  };
}
