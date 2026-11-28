import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Bell,
  ChevronRight,
  PiggyBank,
  Plus,
  Receipt,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { PAYMENT_METHODS } from '../data/merchants';
import { isSameBillingMonth } from '../engines/budgetEngine';
import { BudgetCategoryId } from '../types';
import { formatDateShort, formatINR } from '../utils/format';
import { BudgetIcon } from '../components/BudgetIcon';
import { BottomSheet } from '../components/BottomSheet';

export const BudgetPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const paramCategory = searchParams.get('category');
  const paramAction = searchParams.get('action');

  const {
    state,
    isMobileViewport,
    budgetOverview,
    basketOptimisation,
    updateBudgetCategory,
    addCustomBudgetCategory,
    deleteCustomBudgetCategory,
    reallocateBudget,
    updateCategoryAlertThreshold,
    addManualExpense,
    allocateBudgetSavingsToGoal,
    setCycleDaysOverride,
  } = useApp();

  const [detailCategoryId, setDetailCategoryId] = useState<string | null>(paramCategory);
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(paramAction === 'add');
  const [reallocateSheetOpen, setReallocateSheetOpen] = useState(false);
  const [newCatSheetOpen, setNewCatSheetOpen] = useState(false);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    const now = new Date();
    keys.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    for (const tx of state.transactions) {
      keys.add(tx.date.slice(0, 7));
    }
    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .map((key) => {
        const [yr, mo] = key.split('-').map(Number);
        const label = new Date(yr, mo - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        });
        return { key, label };
      });
  }, [state.transactions]);

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    () => monthOptions[0]?.key ?? new Date().toISOString().slice(0, 7)
  );

  // Add custom category
  const [newCatName, setNewCatName] = useState('');
  const [newCatAlloc, setNewCatAlloc] = useState(2000);

  // Reallocate state
  const [fromCat, setFromCat] = useState<BudgetCategoryId>('entertainment');
  const [toCat, setToCat] = useState<BudgetCategoryId>('groceries');
  const [reallocAmount, setReallocAmount] = useState(500);
  const [reallocMsg, setReallocMsg] = useState<string | null>(null);

  // Manual expense state
  const [expTitle, setExpTitle] = useState('');
  const [expMerchant, setExpMerchant] = useState('');
  const [expCategory, setExpCategory] = useState<BudgetCategoryId>('food');
  const [expAmount, setExpAmount] = useState(350);
  const [expPaymentId, setExpPaymentId] = useState('upi');

  // Goal sweep state inside category detail sheet
  const [sweepGoalId, setSweepGoalId] = useState(state.goals[0]?.id ?? '');
  const [sweepAmount, setSweepAmount] = useState(500);
  const [sweepMsg, setSweepMsg] = useState<string | null>(null);

  useEffect(() => {
    if (paramCategory) setDetailCategoryId(paramCategory);
    if (paramAction === 'add') setExpenseSheetOpen(true);
  }, [paramCategory, paramAction]);

  const isViewingCurrentMonth =
    selectedMonthKey ===
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  const monthTransactions = useMemo(
    () =>
      state.transactions.filter(
        (t) => t.status === 'confirmed' && t.date.startsWith(selectedMonthKey)
      ),
    [state.transactions, selectedMonthKey]
  );

  const donutData = useMemo(
    () => [
      {
        name: 'Available',
        value: Math.max(0, budgetOverview.availableDiscretionaryBalance),
        color: '#006B45',
      },
      {
        name: 'Spent',
        value: Math.max(0, budgetOverview.discretionarySpent),
        color: '#FF785E',
      },
      {
        name: 'Protected',
        value: Math.max(0, budgetOverview.protectedSavingsAllocated),
        color: '#91EFBC',
      },
    ],
    [
      budgetOverview.availableDiscretionaryBalance,
      budgetOverview.discretionarySpent,
      budgetOverview.protectedSavingsAllocated,
    ]
  );

  const chartData = useMemo(
    () =>
      budgetOverview.discretionarySummaries.map((s) => ({
        name: s.category.name.split(' ')[0],
        Spent: s.spent,
        Remaining: Math.max(0, s.remaining),
      })),
    [budgetOverview.discretionarySummaries]
  );

  const detailSummary = budgetOverview.categorySummaries.find(
    (c) => c.category.id === detailCategoryId
  );

  const detailTransactions = useMemo(
    () =>
      state.transactions.filter(
        (t) =>
          t.categoryId === detailCategoryId &&
          t.status === 'confirmed' &&
          isSameBillingMonth(t.date)
      ),
    [state.transactions, detailCategoryId]
  );

  const currentMonthRecent = useMemo(
    () => monthTransactions.slice(0, 6),
    [monthTransactions]
  );

  const handleReallocate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = reallocateBudget(fromCat, toCat, reallocAmount);
    setReallocMsg(
      res.ok ? `Moved ${formatINR(reallocAmount)} cleanly.` : res.error ?? 'Could not reallocate.'
    );
    if (res.ok) {
      setTimeout(() => {
        setReallocMsg(null);
        setReallocateSheetOpen(false);
      }, 1200);
    }
  };

  const handleManualExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || expAmount <= 0) return;
    const pm = PAYMENT_METHODS.find((m) => m.id === expPaymentId) ?? PAYMENT_METHODS[0];
    addManualExpense({
      title: expTitle,
      merchantName: expMerchant || 'Local Merchant',
      categoryId: expCategory,
      amountPaid: expAmount,
      paymentMethodId: pm.id,
      paymentMethodName: pm.shortName,
    });
    setExpTitle('');
    setExpMerchant('');
    setExpenseSheetOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D]"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-editorial text-xl text-[#103E32]">Budget</h1>
            <p className="text-[10px] text-[#68746D]">
              Online, QR pay &amp; manual spend unified
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={selectedMonthKey}
            onChange={(e) => setSelectedMonthKey(e.target.value)}
            aria-label="Select month"
            className="min-h-[38px] bg-white border border-[#E2E6DF] rounded-xl px-2.5 py-1 text-xs font-semibold text-[#17231D]"
          >
            {monthOptions.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={state.cycleDaysOverride === null ? 'auto' : String(state.cycleDaysOverride)}
            onChange={(e) =>
              setCycleDaysOverride(e.target.value === 'auto' ? null : Number(e.target.value))
            }
            aria-label="Cycle remaining days"
            className="min-h-[38px] bg-white border border-[#E2E6DF] rounded-xl px-2 py-1 text-xs font-semibold text-[#103E32]"
          >
            <option value="auto">{budgetOverview.remainingDaysInCycle}d left</option>
            <option value="30">30d</option>
            <option value="15">15d</option>
            <option value="5">5d</option>
            <option value="0">0d</option>
          </select>
        </div>
      </div>

      {!isViewingCurrentMonth && (
        <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] px-3.5 py-2 text-xs text-[#103E32]">
          Viewing historical transaction log for{' '}
          <strong>{monthOptions.find((m) => m.key === selectedMonthKey)?.label}</strong>. Live
          category envelopes below reflect the active cycle.
        </div>
      )}

      {/* Allocation Validation & Overspending Warnings */}
      {!budgetOverview.isAllocationValid && (
        <div className="rounded-xl bg-[#FFF2EE] border border-[#FF785E]/50 px-3.5 py-2.5 text-xs text-[#B93822] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Allocations ({formatINR(budgetOverview.totalAllocated)}) exceed monthly income (
            {formatINR(budgetOverview.totalIncome)}).
          </span>
        </div>
      )}

      {budgetOverview.isOverspentOverall && (
        <div className="rounded-xl bg-[#FFF2EE] border border-[#FF785E] px-3.5 py-2.5 text-xs text-[#B93822] flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Discretionary budgets overspent by {formatINR(budgetOverview.overspentAmount)}. Daily allowance paused at ₹0.
          </span>
        </div>
      )}

      {/* Circular Spending Breakdown Card (Matches Reference) */}
      <section className="rounded-2xl bg-white border border-[#E2E6DF] p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative w-32 h-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  innerRadius={40}
                  outerRadius={56}
                  paddingAngle={2}
                  stroke="none"
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-sm font-bold text-[#103E32] tabular-nums">
                {formatINR(budgetOverview.availableDiscretionaryBalance)}
              </span>
              <span className="text-[10px] text-[#68746D]">Available</span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#68746D]">Income</span>
              <strong className="text-[#17231D]">{formatINR(budgetOverview.totalIncome)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#68746D]">Protected + Fixed</span>
              <strong className="text-[#103E32]">
                {formatINR(
                  budgetOverview.protectedSavingsAllocated + budgetOverview.fixedExpensesAllocated
                )}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#68746D]">Spent (discretionary)</span>
              <strong className="text-[#B93822]">
                -{formatINR(budgetOverview.discretionarySpent)}
              </strong>
            </div>
            <div className="pt-1 border-t border-[#E2E6DF] flex justify-between">
              <span className="text-[#68746D]">Daily pocket money</span>
              <strong className="text-[#006B45]">
                {formatINR(budgetOverview.dailySafeToSpend)}/day
              </strong>
            </div>
            {budgetOverview.upcomingCommittedEssentials > 0 && (
              <div className="flex justify-between text-[11px] text-[#68746D]">
                <span>Reserved essentials</span>
                <span className="font-semibold text-[#103E32]">
                  {formatINR(budgetOverview.upcomingCommittedEssentials)}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quick Action Buttons (Open Bottom Sheets) */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setExpenseSheetOpen(true)}
          className="min-h-[44px] px-2.5 py-2 rounded-xl bg-white border border-[#E2E6DF] text-xs font-semibold text-[#103E32] flex items-center justify-center gap-1.5 hover:border-[#103E32]/40"
        >
          <Plus className="w-3.5 h-3.5" /> Add expense
        </button>
        <button
          type="button"
          onClick={() => setReallocateSheetOpen(true)}
          className="min-h-[44px] px-2.5 py-2 rounded-xl bg-white border border-[#E2E6DF] text-xs font-semibold text-[#103E32] flex items-center justify-center gap-1.5 hover:border-[#103E32]/40"
        >
          <ArrowRightLeft className="w-3.5 h-3.5" /> Reallocate
        </button>
        <button
          type="button"
          onClick={() => setNewCatSheetOpen(true)}
          className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#E6EFE3] text-xs font-semibold text-[#103E32] flex items-center justify-center gap-1.5 hover:bg-[#d7e6d3]"
        >
          <Plus className="w-3.5 h-3.5" /> Category
        </button>
      </div>

      {/* Category Envelopes (Tappable Rows) */}
      <section className="space-y-2.5">
        <h2 className="font-editorial text-lg text-[#17231D]">Category allocations</h2>

        <div className={`grid grid-cols-1 gap-2.5 ${isMobileViewport ? '' : 'md:grid-cols-2'}`}>
          {budgetOverview.categorySummaries.map((item) => {
            const barPct = Math.min(100, item.percentUsed);
            const barColor =
              item.status === 'overspent'
                ? 'bg-[#FF785E]'
                : item.status === 'near_limit'
                ? 'bg-[#D97706]'
                : item.category.type === 'savings'
                ? 'bg-[#91EFBC]'
                : 'bg-[#103E32]';

            return (
              <button
                key={item.category.id}
                type="button"
                onClick={() => setDetailCategoryId(item.category.id)}
                className="w-full text-left bg-white border border-[#E2E6DF] rounded-2xl p-3.5 hover:border-[#103E32]/40 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
                      <BudgetIcon iconKey={item.category.iconKey} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#17231D] truncate flex items-center gap-1.5">
                        {item.category.name}
                        {item.category.type !== 'discretionary' && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#E6EFE3] text-[#103E32] capitalize">
                            {item.category.type}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#68746D] tabular-nums">
                        {formatINR(item.spent)} spent of {formatINR(item.category.allocated)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        item.status === 'overspent' ? 'text-[#B93822]' : 'text-[#103E32]'
                      }`}
                    >
                      {item.remaining < 0
                        ? `-${formatINR(Math.abs(item.remaining))}`
                        : `${formatINR(item.remaining)} left`}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#68746D]" />
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#E6EFE3] overflow-hidden">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${barPct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Spending Breakdown Chart */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <h3 className="text-sm font-semibold text-[#17231D]">
          Discretionary spent vs remaining
        </h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E6DF" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#68746D' }} />
              <YAxis tick={{ fontSize: 10, fill: '#68746D' }} />
              <Tooltip
                formatter={(val: number) => formatINR(val)}
                contentStyle={{ borderRadius: 12, borderColor: '#E2E6DF', fontSize: 12 }}
              />
              <Bar dataKey="Spent" stackId="a" fill="#103E32" />
              <Bar dataKey="Remaining" stackId="a" fill="#91EFBC" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Recent Transactions (Current Cycle) */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#17231D]">Recent cycle transactions</h3>
          <button
            onClick={() => navigate('/transactions')}
            className="text-xs font-semibold text-[#103E32] hover:underline"
          >
            All history
          </button>
        </div>
        <div className="divide-y divide-[#E2E6DF]">
          {currentMonthRecent.map((tx) => (
            <div key={tx.id} className="py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-[#17231D] truncate">{tx.title}</div>
                <div className="text-[11px] text-[#68746D]">
                  {tx.merchantName} • {formatDateShort(tx.date)}
                </div>
              </div>
              <span className="font-bold tabular-nums text-[#17231D] shrink-0">
                {formatINR(tx.amountPaid)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORY DETAIL BOTTOM SHEET (With Groceries -> Monthly Essentials bridge!) */}
      <BottomSheet
        open={Boolean(detailSummary)}
        onClose={() => {
          setDetailCategoryId(null);
          setSweepMsg(null);
        }}
        title={detailSummary?.category.name ?? 'Category'}
        subtitle={
          detailSummary
            ? `Allocated ${formatINR(detailSummary.category.allocated)} • Spent ${formatINR(detailSummary.spent)} • ${detailSummary.remaining < 0 ? `${formatINR(Math.abs(detailSummary.remaining))} over` : `${formatINR(detailSummary.remaining)} left`}`
            : undefined
        }
      >
        {detailSummary && (
          <div className="space-y-4">
            {/* Groceries Shopping Decision Bridge */}
            {detailSummary.category.id === 'groceries' && (
              <div className="rounded-2xl bg-[#FFF2EE] border border-[#F6D3C9] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B93822]">
                    <ShoppingBasket className="w-4 h-4" />
                    Recurring Monthly Essentials
                  </span>
                  <span className="text-xs font-bold text-[#103E32] tabular-nums">
                    {state.basket.length} items
                  </span>
                </div>
                <p className="text-xs text-[#17231D] leading-relaxed">
                  Usual basket{' '}
                  <strong>{formatINR(basketOptimisation.recommended?.usualTotal ?? 5000)}</strong>{' '}
                  can be optimised to{' '}
                  <strong>{formatINR(basketOptimisation.recommended?.finalPayable ?? 4200)}</strong>{' '}
                  (save{' '}
                  <strong>
                    {formatINR(basketOptimisation.recommended?.totalSavingsVsUsual ?? 800)}
                  </strong>
                  ).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDetailCategoryId(null);
                    navigate('/essentials');
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#103E32] text-white text-xs font-semibold flex items-center justify-between"
                >
                  <span>Optimise grocery basket</span>
                  <ArrowRight className="w-4 h-4 text-[#91EFBC]" />
                </button>
              </div>
            )}

            {/* Edit Allocation & Alert Threshold */}
            <div className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
              <label className="block">
                <span className="text-xs font-semibold text-[#68746D]">
                  Monthly allocation (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  step={250}
                  value={detailSummary.category.allocated}
                  onChange={(e) =>
                    updateBudgetCategory(
                      detailSummary.category.id,
                      Number(e.target.value) || 0
                    )
                  }
                  className="mt-1 w-full min-h-[44px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 py-2 text-sm font-bold tabular-nums"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#68746D]">
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" /> Spending alert threshold
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#17231D]">
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={detailSummary.category.alertThresholdPct}
                    onChange={(e) =>
                      updateCategoryAlertThreshold(
                        detailSummary.category.id,
                        Number(e.target.value) || 80
                      )
                    }
                    className="w-14 bg-[#F8F6F0] border border-[#E2E6DF] rounded-lg px-2 py-1 text-center"
                  />
                  %
                </span>
              </label>

              {detailSummary.category.isCustom && (
                <button
                  type="button"
                  onClick={() => {
                    deleteCustomBudgetCategory(detailSummary.category.id);
                    setDetailCategoryId(null);
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-[#FFF2EE] text-[#B93822] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete custom category
                </button>
              )}
            </div>

            {/* Sweep unused money to Savings Goal */}
            {detailSummary.category.type === 'discretionary' && detailSummary.remaining > 0 && (
              <div className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#17231D] flex items-center gap-1.5">
                  <PiggyBank className="w-4 h-4 text-[#103E32]" />
                  Move unused balance to a savings goal
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={sweepGoalId}
                    onChange={(e) => setSweepGoalId(e.target.value)}
                    className="col-span-2 min-h-[42px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 text-xs"
                  >
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={detailSummary.remaining}
                    value={sweepAmount}
                    onChange={(e) => setSweepAmount(Number(e.target.value) || 0)}
                    className="min-h-[42px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 text-xs font-bold tabular-nums"
                  />
                </div>
                {sweepMsg && <p className="text-xs font-medium text-[#103E32]">{sweepMsg}</p>}
                <button
                  type="button"
                  onClick={() => {
                    const res = allocateBudgetSavingsToGoal({
                      fromCategoryId: detailSummary.category.id,
                      goalId: sweepGoalId,
                      amount: sweepAmount,
                    });
                    setSweepMsg(
                      res.ok
                        ? `Moved ${formatINR(sweepAmount)} to Protected Savings Goal.`
                        : res.error ?? 'Failed'
                    );
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold"
                >
                  Allocate to goal (no double-counting)
                </button>
              </div>
            )}

            {/* Category Transactions */}
            <div className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs font-semibold text-[#17231D] flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#103E32]" />
                Transactions this cycle ({detailTransactions.length})
              </h4>
              {detailTransactions.length === 0 ? (
                <p className="text-xs text-[#68746D] py-2">
                  No confirmed transactions in {detailSummary.category.name} yet this month.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E6DF]">
                  {detailTransactions.map((tx) => (
                    <div key={tx.id} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-[#17231D]">{tx.title}</div>
                        <div className="text-[11px] text-[#68746D]">
                          {tx.merchantName} • {formatDateShort(tx.date)}
                        </div>
                      </div>
                      <span className="font-semibold tabular-nums">{formatINR(tx.amountPaid)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </BottomSheet>

      {/* ADD EXPENSE BOTTOM SHEET */}
      <BottomSheet
        open={expenseSheetOpen}
        onClose={() => setExpenseSheetOpen(false)}
        title="Add manual expense"
        subtitle="Deducts directly from your selected monthly category"
      >
        <form onSubmit={handleManualExpense} className="space-y-3">
          <input
            type="text"
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="Expense description (e.g. Dinner with friends)"
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 py-2 text-sm"
            required
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
            >
              {state.budgets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={expAmount}
              onChange={(e) => setExpAmount(Number(e.target.value) || 0)}
              placeholder="Amount ₹"
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={expMerchant}
              onChange={(e) => setExpMerchant(e.target.value)}
              placeholder="Merchant (optional)"
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs"
            />
            <select
              value={expPaymentId}
              onChange={(e) => setExpPaymentId(e.target.value)}
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.shortName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Save expense
          </button>
        </form>
      </BottomSheet>

      {/* REALLOCATE BOTTOM SHEET */}
      <BottomSheet
        open={reallocateSheetOpen}
        onClose={() => setReallocateSheetOpen(false)}
        title="Reallocate unused money"
        subtitle="Move unspent allowance between categories without changing total income"
      >
        <form onSubmit={handleReallocate} className="space-y-3">
          <select
            value={fromCat}
            onChange={(e) => setFromCat(e.target.value)}
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
          >
            {state.budgets.map((b) => (
              <option key={b.id} value={b.id}>
                From: {b.name}
              </option>
            ))}
          </select>
          <select
            value={toCat}
            onChange={(e) => setToCat(e.target.value)}
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
          >
            {state.budgets.map((b) => (
              <option key={b.id} value={b.id}>
                To: {b.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            step={100}
            value={reallocAmount}
            onChange={(e) => setReallocAmount(Number(e.target.value) || 0)}
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
          />
          {reallocMsg && <p className="text-xs font-medium text-[#103E32]">{reallocMsg}</p>}
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Transfer allocation
          </button>
        </form>
      </BottomSheet>

      {/* NEW CUSTOM CATEGORY BOTTOM SHEET */}
      <BottomSheet
        open={newCatSheetOpen}
        onClose={() => setNewCatSheetOpen(false)}
        title="Add budget category"
        subtitle="Create a custom discretionary envelope"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCatName.trim()) return;
            addCustomBudgetCategory(newCatName, newCatAlloc);
            setNewCatName('');
            setNewCatSheetOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Category name (e.g. Health, Books, Pets)"
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 text-sm"
            required
          />
          <input
            type="number"
            min={0}
            step={250}
            value={newCatAlloc}
            onChange={(e) => setNewCatAlloc(Number(e.target.value) || 0)}
            placeholder="Monthly limit ₹"
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 text-sm font-bold tabular-nums"
          />
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Create category
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
