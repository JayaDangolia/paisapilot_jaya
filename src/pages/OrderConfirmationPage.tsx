import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/format';

export const OrderConfirmationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, budgetOverview, allocateBudgetSavingsToGoal } = useApp();

  const orderId = searchParams.get('orderId') ?? state.lastOrderId;
  const tx = state.transactions.find((t) => t.orderId === orderId) ?? state.transactions[0];

  const [selectedGoalId, setSelectedGoalId] = useState<string>(state.goals[0]?.id ?? '');
  const [allocationFeedback, setAllocationFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (!tx) {
    return (
      <div className="bg-white border border-[#E2E6DF] rounded-2xl p-8 text-center space-y-3">
        <h1 className="font-editorial text-2xl text-[#103E32]">Order not found</h1>
        <button
          onClick={() => navigate('/')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#103E32] text-white text-xs font-semibold"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const savingsAchieved = Math.max(
    0,
    tx.priceComparisonSavings + tx.bulkSavings + tx.instantDiscount + tx.deliverySavings
  );
  const categorySummary = budgetOverview.categorySummaries.find(
    (c) => c.category.id === tx.categoryId
  );
  const categoryRemaining = Math.max(0, categorySummary?.remaining ?? 0);
  const allocatableAmount = Math.min(savingsAchieved, categoryRemaining);
  const alreadyAllocatedForOrder = Boolean(
    tx.orderId && state.allocatedOrderIds.includes(tx.orderId)
  );

  const handleAllocateToGoal = () => {
    if (!selectedGoalId || allocatableAmount <= 0) return;
    const res = allocateBudgetSavingsToGoal({
      fromCategoryId: tx.categoryId,
      goalId: selectedGoalId,
      amount: allocatableAmount,
      orderId: tx.orderId,
    });
    if (res.ok) {
      const goal = state.goals.find((g) => g.id === selectedGoalId);
      setAllocationFeedback({
        ok: true,
        message: `Moved ${formatINR(allocatableAmount)} from ${categorySummary?.category.name ?? 'budget'} into "${goal?.name ?? 'Savings Goal'}" (Protected Savings). No double-counting.`,
      });
    } else {
      setAllocationFeedback({
        ok: false,
        message: res.error ?? 'Could not allocate savings.',
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <motion.section
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-6 text-center space-y-4"
      >
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="w-14 h-14 rounded-2xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center mx-auto"
        >
          <CheckCircle2 className="w-8 h-8 stroke-[2]" />
        </motion.div>

        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#103E32] bg-[#E6EFE3] px-2.5 py-1 rounded-md">
            Order Confirmed • {tx.orderId ?? tx.id}
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl text-[#103E32] mt-3">
            {savingsAchieved > 0
              ? `You just saved ${formatINR(savingsAchieved)}.`
              : 'Your demo order is confirmed.'}
          </h1>
          <p className="text-xs text-[#68746D] mt-1">
            {tx.title} • Paid via {tx.paymentMethodName} ({tx.merchantName})
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1 text-left tabular-nums">
          <div className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-3">
            <div className="text-[11px] text-[#68746D]">Final amount paid</div>
            <div className="text-lg font-bold text-[#17231D]">{formatINR(tx.amountPaid)}</div>
          </div>
          <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] p-3">
            <div className="text-[11px] text-[#103E32]">Savings achieved</div>
            <div className="text-lg font-bold text-[#103E32]">{formatINR(savingsAchieved)}</div>
          </div>
          <div className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-3">
            <div className="text-[11px] text-[#68746D]">
              Updated {categorySummary?.category.name.toLowerCase() ?? 'category'} budget
            </div>
            <div className="text-lg font-bold text-[#17231D]">
              {formatINR(categorySummary?.remaining ?? 0)} left
            </div>
          </div>
          <div className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-3">
            <div className="text-[11px] text-[#68746D]">Updated spending balance</div>
            <div className="text-lg font-bold text-[#17231D]">
              {formatINR(budgetOverview.availableDiscretionaryBalance)}
            </div>
          </div>
        </div>
      </motion.section>

      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
            <PiggyBank className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-editorial text-lg text-[#17231D]">
              Put your {formatINR(allocatableAmount > 0 ? allocatableAmount : savingsAchieved)} surplus to work
            </h2>
            <p className="text-xs text-[#68746D] mt-0.5">
              Moving money to a goal deducts it from spendable budget into Protected Savings so it is never double-counted.
            </p>
          </div>
        </div>

        {allocationFeedback ? (
          <div
            className={`rounded-xl p-3.5 text-xs font-medium flex items-start gap-2 ${
              allocationFeedback.ok
                ? 'bg-[#E6EFE3] border border-[#91EFBC] text-[#103E32]'
                : 'bg-[#FFF2EE] border border-[#FF785E]/40 text-[#B93822]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{allocationFeedback.message}</span>
          </div>
        ) : alreadyAllocatedForOrder ? (
          <div className="rounded-xl p-3.5 bg-[#E6EFE3] border border-[#91EFBC] text-xs font-medium text-[#103E32]">
            Savings from this order have already been transferred to your goal.
          </div>
        ) : allocatableAmount > 0 ? (
          <div className="space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#68746D]">
                Select goal for {formatINR(allocatableAmount)}
              </span>
              <select
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="mt-1 w-full min-h-[44px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 py-2 text-sm font-medium"
              >
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({formatINR(g.savedAmount)} / {formatINR(g.targetAmount)})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleAllocateToGoal}
                className="min-h-[46px] py-3 px-4 rounded-xl bg-[#103E32] text-white text-xs font-semibold hover:bg-[#082D23] flex items-center justify-center gap-2"
              >
                <span>Move to a savings goal ({formatINR(allocatableAmount)})</span>
                <ArrowRight className="w-4 h-4 text-[#91EFBC]" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/budget')}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] text-[#17231D] text-xs font-semibold hover:border-[#103E32]"
              >
                Keep in my budget
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl p-3 bg-[#F8F6F0] border border-[#E2E6DF] text-xs text-[#68746D]">
            No unused balance remains in {categorySummary?.category.name ?? 'this category'} to transfer.
          </div>
        )}

        <div className="pt-2 border-t border-[#E2E6DF] flex items-center justify-between gap-2">
          <button
            onClick={() => navigate('/wealth')}
            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#103E32] hover:underline"
          >
            <TrendingUp className="w-4 h-4" /> Explore wealth growth
          </button>
          <button
            onClick={() => navigate('/')}
            className="min-h-[38px] text-xs font-semibold text-[#68746D] hover:text-[#17231D]"
          >
            Done • Home
          </button>
        </div>
      </section>
    </div>
  );
};
