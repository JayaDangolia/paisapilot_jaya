import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Coins,
  Lock,
  ShieldAlert,
  Store,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BudgetCategoryId } from '../types';
import { formatINR } from '../utils/format';
import { BottomSheet } from '../components/BottomSheet';

export const ScanPreviewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    isActualMobileDevice,
    isMobileViewport,
    budgetOverview,
    confirmDemoScanPayment,
    reallocateBudget,
  } = useApp();

  const draft = state.scanDraft;

  const [amountInput, setAmountInput] = useState<string>(
    draft?.amount ? String(draft.amount) : ''
  );
  const [categoryId, setCategoryId] = useState<BudgetCategoryId>(
    draft?.categoryId ?? 'groceries'
  );
  const [note, setNote] = useState<string>(draft?.note ?? '');
  const [submitting, setSubmitting] = useState(false);

  // Reallocate sheet if overspent
  const [reallocOpen, setReallocOpen] = useState(false);
  const [fromCatId, setFromCatId] = useState<BudgetCategoryId>('entertainment');
  const [reallocMsg, setReallocMsg] = useState<string | null>(null);

  if (!draft) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate('/scan')}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#17231D]"
        >
          <ArrowLeft className="w-5 h-5" /> Back to Scanner
        </button>
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-6 text-center space-y-3">
          <h1 className="font-editorial text-2xl text-[#103E32]">No scanned QR active</h1>
          <p className="text-xs text-[#68746D]">
            Scan a UPI QR code or try the demo merchant QR to preview its budget impact.
          </p>
          <button
            onClick={() => navigate('/scan')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#006B45] text-white text-xs font-semibold"
          >
            Open Scan &amp; Pay
          </button>
        </div>
      </div>
    );
  }

  const numericAmount = Math.max(0, Math.round(Number(amountInput) || 0));
  const discretionaryCats = budgetOverview.discretionarySummaries;
  const activeCatSummary =
    budgetOverview.categorySummaries.find((c) => c.category.id === categoryId) ??
    discretionaryCats[0];

  const categoryAllocated = activeCatSummary?.category.allocated ?? 0;
  const categorySpent = activeCatSummary?.spent ?? 0;
  const categoryRemainingBefore = activeCatSummary?.remaining ?? 0;
  const balanceAfterPayment = categoryRemainingBefore - numericAmount;
  const withinBudget = balanceAfterPayment >= 0;

  const newDiscretionaryAfterReserve = Math.max(
    0,
    budgetOverview.availableDiscretionaryBalance -
      numericAmount -
      budgetOverview.upcomingCommittedEssentials
  );
  const daysLeft = budgetOverview.remainingDaysInCycle;
  const dailyAllowanceAfter =
    daysLeft > 0
      ? Math.floor(newDiscretionaryAfterReserve / daysLeft)
      : newDiscretionaryAfterReserve;

  const upcomingReserveImpact =
    categoryId === 'groceries' &&
    budgetOverview.upcomingCommittedEssentials > 0 &&
    balanceAfterPayment < budgetOverview.upcomingCommittedEssentials;

  const alreadyConfirmed = state.confirmedIdempotencyKeys.includes(draft.idempotencyKey);

  const handleConfirm = () => {
    if (submitting || alreadyConfirmed || numericAmount <= 0) return;
    setSubmitting(true);
    const res = confirmDemoScanPayment({
      amount: numericAmount,
      categoryId,
      note,
    });
    navigate(
      `/scan/success?orderId=${encodeURIComponent(res.orderId)}&cat=${encodeURIComponent(
        categoryId
      )}&amt=${numericAmount}&payee=${encodeURIComponent(draft.payeeName)}`
    );
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-4 pb-28">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/scan')}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D]"
            aria-label="Back to scanner"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32]">
            Payment Preview
          </h1>
        </div>
        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-[#E6EFE3] text-[#103E32]">
          Simulated UPI
        </span>
      </header>

      {/* Merchant Identity Card */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
          <Store className="w-6 h-6" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] text-[#68746D]">Paying to</div>
          <div className="text-base font-bold text-[#17231D] truncate">{draft.payeeName}</div>
          <div className="text-xs text-[#68746D] font-mono truncate">{draft.upiId}</div>
        </div>
      </section>

      {/* Editable Amount & Category */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3.5">
        <label className="block">
          <span className="text-xs font-semibold text-[#68746D]">
            Amount (₹) {!draft.amount && '— Enter amount manually'}
          </span>
          <div className="mt-1 flex items-center gap-2 border-b-2 border-[#103E32]/25 focus-within:border-[#103E32] pb-1.5">
            <span className="text-2xl font-bold text-[#103E32]">₹</span>
            <input
              type="number"
              min={1}
              max={1000000}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0"
              className="w-full text-3xl font-bold text-[#17231D] tabular-nums bg-transparent focus:outline-none"
            />
          </div>
        </label>

        <div>
          <span className="text-xs font-semibold text-[#68746D] block mb-1.5">
            Expense category
          </span>
          <div className="flex flex-wrap gap-1.5">
            {discretionaryCats.map((c) => (
              <button
                key={c.category.id}
                type="button"
                onClick={() => setCategoryId(c.category.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  categoryId === c.category.id
                    ? 'bg-[#103E32] text-white border-[#103E32]'
                    : 'bg-[#F8F6F0] text-[#17231D] border-[#E2E6DF]'
                }`}
              >
                {c.category.name}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add note (optional)"
          className="w-full min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 text-xs"
        />
      </section>

      {/* Budget-Aware Impact Preview */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68746D]">
          Live budget impact
        </h2>

        <div className="space-y-1.5 text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#68746D]">
              Available {activeCatSummary?.category.name.toLowerCase()} budget
            </span>
            <span className="font-semibold text-[#17231D]">
              {formatINR(categoryAllocated)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#68746D]">Spent so far</span>
            <span className="font-semibold text-[#17231D]">{formatINR(categorySpent)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#68746D]">Payment amount</span>
            <span className="font-semibold text-[#17231D]">-{formatINR(numericAmount)}</span>
          </div>
          <div className="pt-2 border-t border-[#E2E6DF] flex justify-between text-sm font-bold">
            <span>Remaining after payment</span>
            <span className={withinBudget ? 'text-[#103E32]' : 'text-[#B93822]'}>
              {formatINR(balanceAfterPayment)}
            </span>
          </div>
        </div>

        {/* Budget Status Banner */}
        {withinBudget ? (
          <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] px-3.5 py-2.5 text-xs font-semibold text-[#103E32] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Within your monthly budget.</span>
          </div>
        ) : (
          <div className="rounded-xl bg-[#FFF2EE] border border-[#FF785E]/50 p-3 space-y-2">
            <div className="text-xs font-semibold text-[#B93822] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This payment exceeds your remaining {activeCatSummary?.category.name} budget by{' '}
                {formatINR(Math.abs(balanceAfterPayment))}.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReallocOpen(true)}
              className="w-full min-h-[38px] rounded-lg bg-white border border-[#E2E6DF] text-xs font-semibold text-[#103E32] inline-flex items-center justify-center gap-1.5"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" /> Reallocate funds from another category
            </button>
          </div>
        )}

        {/* Daily Allowance & Upcoming Reserved Essentials */}
        <div className="rounded-xl bg-[#FFF8EB] border border-[#F3E2B8] px-3.5 py-2.5 text-xs text-[#17231D] flex items-start gap-2 tabular-nums">
          <Coins className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <div>
            Your daily allowance will be{' '}
            <strong>{formatINR(dailyAllowanceAfter)}/day</strong> after this payment (
            {daysLeft === 0 ? 'final day of cycle' : `${daysLeft} days left`}).
          </div>
        </div>

        {upcomingReserveImpact && (
          <div className="rounded-xl bg-[#FFF2EE] border border-[#F6D3C9] px-3.5 py-2.5 text-[11px] text-[#B93822]">
            Note: Your planned Monthly Essentials basket needs{' '}
            <strong>{formatINR(budgetOverview.upcomingCommittedEssentials)}</strong>; leaving{' '}
            {formatINR(Math.max(0, balanceAfterPayment))} in Groceries may require adjusting your basket or reallocating funds.
          </div>
        )}
      </section>

      {/* Simulation Disclosure */}
      <div className="rounded-xl bg-white border border-[#E2E6DF] px-3.5 py-2.5 text-[11px] text-[#68746D] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-[#103E32] shrink-0 mt-0.5" />
        <span>
          Demo simulation only — no UPI PIN, bank credentials, NPCI network call, or real money transfer occurs.
        </span>
      </div>

      {/* Sticky Confirm Demo Payment Button */}
      <div
        className={`${
          isActualMobileDevice
            ? 'fixed bottom-0 left-0 right-0 w-full max-w-[100vw] box-border px-4 pt-3 pb-3 bg-white/95 backdrop-blur-xs border-t border-[#E2E6DF] safe-bottom'
            : isMobileViewport
            ? 'sticky bottom-0 -mx-4 px-4 pt-3 pb-3 bg-white/95 backdrop-blur-xs border-t border-[#E2E6DF]'
            : 'sticky bottom-4 bg-white border border-[#E2E6DF] rounded-2xl p-4 shadow-lg'
        } z-20`}
      >
        <button
          type="button"
          disabled={submitting || alreadyConfirmed || numericAmount <= 0}
          onClick={handleConfirm}
          className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#006B45] hover:bg-[#103E32] text-white text-sm font-semibold disabled:opacity-45 transition-colors flex items-center justify-center gap-2"
        >
          <Lock className="w-4 h-4 text-[#91EFBC]" />
          <span>
            {numericAmount > 0
              ? `Confirm demo payment • ${formatINR(numericAmount)}`
              : 'Enter amount to continue'}
          </span>
        </button>
      </div>

      {/* Reallocate Funds Bottom Sheet */}
      <BottomSheet
        open={reallocOpen}
        onClose={() => setReallocOpen(false)}
        title={`Top up ${activeCatSummary?.category.name ?? 'budget'}`}
        subtitle="Move unspent allowance from another discretionary category"
      >
        <div className="space-y-3">
          <select
            value={fromCatId}
            onChange={(e) => setFromCatId(e.target.value)}
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
          >
            {discretionaryCats
              .filter((c) => c.category.id !== categoryId && c.remaining > 0)
              .map((c) => (
                <option key={c.category.id} value={c.category.id}>
                  From: {c.category.name} ({formatINR(c.remaining)} left)
                </option>
              ))}
          </select>
          {reallocMsg && <p className="text-xs font-medium text-[#103E32]">{reallocMsg}</p>}
          <button
            type="button"
            onClick={() => {
              const needed = Math.max(100, Math.abs(balanceAfterPayment));
              const res = reallocateBudget(fromCatId, categoryId, needed);
              setReallocMsg(
                res.ok
                  ? `Transferred ${formatINR(needed)} into ${activeCatSummary?.category.name}.`
                  : res.error ?? 'Could not transfer.'
              );
              if (res.ok) setTimeout(() => setReallocOpen(false), 1000);
            }}
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Move {formatINR(Math.max(100, Math.abs(balanceAfterPayment)))} now
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
