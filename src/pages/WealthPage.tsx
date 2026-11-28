import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  LineChart as LineIcon,
  PiggyBank,
  Plus,
  Target,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { calculateWealthProjection } from '../engines/wealthEngine';
import { BudgetCategoryId, SavingsGoal } from '../types';
import { formatINR } from '../utils/format';
import { BottomSheet } from '../components/BottomSheet';

const EDUCATIONAL_TOPICS = [
  {
    title: 'Compounding',
    body: 'Small recurring savings reinvested over long horizons grow on both principal and prior returns—making consistency matter most.',
  },
  {
    title: 'Emergency funds',
    body: 'Build 3–6 months of core expenses in liquid instruments before market exposure so surprises never trigger high-interest debt.',
  },
  {
    title: 'Systematic Investment Plans (SIPs)',
    body: 'Fixed monthly investments average out market volatility through rupee-cost averaging.',
  },
  {
    title: 'Inflation & risk',
    body: 'Match longer-horizon goals to growth assets and keep near-term reserves liquid; higher return expectations carry higher volatility.',
  },
];

const STOCK_WATCHLIST_SAMPLE = [
  { symbol: 'NIFTYBEES', name: 'Nippon India Nifty 50 ETF', pe: '22.4x (Sample)', note: 'Broad index concept' },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd.', pe: '18.9x (Sample)', note: 'Banking education example' },
  { symbol: 'TCS', name: 'Tata Consultancy Services', pe: '29.1x (Sample)', note: 'IT cash-flow case study' },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever Ltd.', pe: '54.2x (Sample)', note: 'FMCG staples example' },
];

export const WealthPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    budgetOverview,
    realisedSavingsThisMonth,
    totalLifetimeRealisedSavings,
    monthlySavingsHistory,
    createSavingsGoal,
    allocateBudgetSavingsToGoal,
  } = useApp();

  const [monthlyP, setMonthlyP] = useState<number>(800);
  const [years, setYears] = useState<number>(10);
  const [annualReturn, setAnnualReturn] = useState<number>(10);

  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [allocateSheetOpen, setAllocateSheetOpen] = useState(false);

  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState(50000);
  const [goalSaved, setGoalSaved] = useState(0);
  const [goalMonths, setGoalMonths] = useState(12);
  const [goalCat, setGoalCat] = useState<SavingsGoal['category']>('education');

  const [allocFromCat, setAllocFromCat] = useState<BudgetCategoryId>('groceries');
  const [allocToGoalId, setAllocToGoalId] = useState<string>(state.goals[0]?.id ?? '');
  const [allocAmount, setAllocAmount] = useState<number>(500);
  const [allocMsg, setAllocMsg] = useState<string | null>(null);

  const projection = useMemo(
    () => calculateWealthProjection(monthlyP, years, annualReturn),
    [monthlyP, years, annualReturn]
  );

  const zeroReturnTotal = monthlyP * years * 12;
  const annualisedSavingsEstimate = realisedSavingsThisMonth * 12;

  const emergencyGoal = state.goals.find((g) => g.category === 'emergency') ?? state.goals[0];
  const emergencyPct = emergencyGoal
    ? Math.min(100, Math.round((emergencyGoal.savedAmount / emergencyGoal.targetAmount) * 100))
    : 0;

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim() || goalTarget <= 0) return;
    createSavingsGoal({
      name: goalName.trim(),
      targetAmount: Math.max(1000, goalTarget),
      savedAmount: Math.max(0, goalSaved),
      targetMonths: Math.max(1, goalMonths),
      category: goalCat,
    });
    setGoalName('');
    setGoalSaved(0);
    setGoalSheetOpen(false);
  };

  const handleAllocate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocToGoalId) return;
    const res = allocateBudgetSavingsToGoal({
      fromCategoryId: allocFromCat,
      goalId: allocToGoalId,
      amount: allocAmount,
    });
    setAllocMsg(
      res.ok
        ? `Moved ${formatINR(allocAmount)} into Protected Savings Goal without double-counting.`
        : res.error ?? 'Could not allocate'
    );
    if (res.ok) {
      setTimeout(() => {
        setAllocMsg(null);
        setAllocateSheetOpen(false);
      }, 1300);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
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
            <h1 className="font-editorial text-xl text-[#103E32]">Wealth</h1>
            <p className="text-[10px] text-[#68746D]">
              Recorded demo savings &amp; hypothetical growth
            </p>
          </div>
        </div>
        <span className="text-[10px] font-semibold text-[#103E32] bg-[#E6EFE3] px-2 py-1 rounded-lg">
          Educational
        </span>
      </header>

      {/* Dark-Green Summary Card with Coin & Growing Plant Illustration */}
      <section className="rounded-2xl bg-gradient-to-br from-[#103E32] to-[#082D23] text-white p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] text-[#C7D7CE]">Total realised savings</div>
          <div className="text-3xl font-bold tabular-nums text-[#91EFBC]">
            {formatINR(totalLifetimeRealisedSavings)}
          </div>
          <div className="text-[11px] text-[#E6EFE3] tabular-nums">
            +{formatINR(realisedSavingsThisMonth)} this month • {monthlySavingsHistory.length} months
          </div>
        </div>

        {/* Tasteful Coin Stack & Growing Plant SVG */}
        <svg viewBox="0 0 88 80" className="w-20 h-20 shrink-0" aria-hidden="true">
          {/* Growing sprout */}
          <path d="M28 62 C28 42 29 30 29 22" stroke="#91EFBC" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M29 34 C18 32 14 22 22 18 C28 15 31 24 29 34 Z" fill="#91EFBC" />
          <path d="M29 27 C39 22 45 13 37 9 C30 6 27 16 29 27 Z" fill="#E6EFE3" />
          {/* Coin stack */}
          <ellipse cx="58" cy="64" rx="16" ry="5" fill="#D97706" />
          <rect x="42" y="54" width="32" height="10" fill="#B45309" />
          <ellipse cx="58" cy="54" rx="16" ry="5" fill="#FBBF24" />
          <rect x="42" y="44" width="32" height="10" fill="#D97706" />
          <ellipse cx="58" cy="44" rx="16" ry="5" fill="#FCD34D" />
          <rect x="42" y="34" width="32" height="10" fill="#F59E0B" />
          <ellipse cx="58" cy="34" rx="16" ry="5" fill="#FDE68A" />
          <text x="58" y="36.5" textAnchor="middle" fontSize="8" fontWeight="800" fill="#78350F">
            ₹
          </text>
        </svg>
      </section>

      {/* Supporting KPIs */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white border border-[#E2E6DF] p-3">
          <div className="text-[10px] text-[#68746D]">This month</div>
          <div className="text-base font-bold tabular-nums text-[#103E32] mt-0.5">
            {formatINR(realisedSavingsThisMonth)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E6DF] p-3">
          <div className="text-[10px] text-[#68746D]">Annualised pace</div>
          <div className="text-base font-bold tabular-nums text-[#17231D] mt-0.5">
            {formatINR(annualisedSavingsEstimate)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E6DF] p-3">
          <div className="text-[10px] text-[#68746D]">Emergency fund</div>
          <div className="text-base font-bold tabular-nums text-[#103E32] mt-0.5">
            {emergencyPct}%
          </div>
        </div>
      </div>

      {/* Savings Goals */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-lg text-[#17231D] flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#103E32]" />
            Savings goals
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAllocateSheetOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#103E32] text-white text-[11px] font-semibold"
            >
              <PiggyBank className="w-3 h-3 text-[#91EFBC]" /> Allocate
            </button>
            <button
              type="button"
              onClick={() => setGoalSheetOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E6EFE3] text-[#103E32] text-[11px] font-semibold"
            >
              <Plus className="w-3 h-3" /> New goal
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {state.goals.map((g) => {
            const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
            return (
              <div
                key={g.id}
                className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#17231D] truncate">{g.name}</div>
                    <div className="text-[10px] text-[#68746D]">
                      Target {formatINR(g.targetAmount)} • {g.targetMonths}m
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="text-xs font-bold text-[#103E32]">{formatINR(g.savedAmount)}</div>
                    <div className="text-[10px] text-[#68746D]">{pct}%</div>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-white border border-[#E2E6DF] overflow-hidden">
                  <div className="h-full rounded-full bg-[#103E32]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Historical Realised Savings Chart (Reconciled with Transactions) */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div>
          <h2 className="font-editorial text-lg text-[#17231D]">Monthly realised savings</h2>
          <p className="text-[11px] text-[#68746D]">
            Directly computed from confirmed transactions (price + card + delivery wins)
          </p>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlySavingsHistory}
              margin={{ top: 8, right: 6, left: -18, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E6DF" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#68746D' }} />
              <YAxis tick={{ fontSize: 10, fill: '#68746D' }} />
              <Tooltip
                formatter={(v: number) => formatINR(v)}
                contentStyle={{ borderRadius: 12, borderColor: '#E2E6DF', fontSize: 12 }}
              />
              <Bar dataKey="priceSavings" name="Price comparison" stackId="s" fill="#103E32" />
              <Bar dataKey="cardDiscounts" name="Card discounts" stackId="s" fill="#91EFBC" />
              <Bar
                dataKey="deliverySaved"
                name="Delivery saved"
                stackId="s"
                fill="#FF785E"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Hypothetical Investment Simulator */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-4">
        <div className="space-y-1">
          <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FFF2EE] text-[#B93822]">
            Hypothetical illustration • Returns not guaranteed
          </span>
          <h2 className="font-editorial text-xl text-[#103E32]">
            Wealth projection calculator
          </h2>
          <p className="text-[11px] text-[#68746D]">
            FV = P × [((1 + r)^n − 1) / r] (handles 0% return scenario)
          </p>
        </div>

        <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] p-3 text-xs text-[#103E32] font-medium">
          Saving <strong>{formatINR(monthlyP)}</strong>/month contributes{' '}
          <strong className="tabular-nums">{formatINR(zeroReturnTotal)}</strong> over{' '}
          <strong>{years} years</strong> before any investment returns.
        </div>

        <div className="space-y-3">
          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#68746D]">Monthly contribution</span>
              <span className="text-[#103E32] tabular-nums">{formatINR(monthlyP)}</span>
            </div>
            <input
              type="range"
              min={200}
              max={20000}
              step={100}
              value={monthlyP}
              onChange={(e) => setMonthlyP(Number(e.target.value))}
              className="w-full accent-[#103E32]"
            />
            <input
              type="number"
              min={0}
              step={100}
              value={monthlyP}
              onChange={(e) => setMonthlyP(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#68746D]">Duration</span>
                <span className="text-[#103E32] tabular-nums">{years} yrs</span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="w-full accent-[#103E32]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#68746D]">Assumed return</span>
                <span className="text-[#103E32] tabular-nums">{annualReturn}% p.a.</span>
              </div>
              <input
                type="range"
                min={0}
                max={18}
                step={0.5}
                value={annualReturn}
                onChange={(e) => setAnnualReturn(Number(e.target.value))}
                className="w-full accent-[#103E32]"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-2.5">
              <div className="text-[10px] text-[#68746D]">Total contributed</div>
              <div className="text-xs sm:text-sm font-bold text-[#17231D] tabular-nums mt-0.5">
                {formatINR(projection.totalContributed)}
              </div>
            </div>
            <div className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-2.5">
              <div className="text-[10px] text-[#68746D]">Hypothetical growth</div>
              <div className="text-xs sm:text-sm font-bold text-[#103E32] tabular-nums mt-0.5">
                {formatINR(projection.potentialGrowth)}
              </div>
            </div>
            <div className="rounded-xl bg-[#103E32] text-white p-2.5">
              <div className="text-[10px] text-[#C7D7CE]">Future value</div>
              <div className="text-xs sm:text-sm font-bold text-[#91EFBC] tabular-nums mt-0.5">
                {formatINR(projection.futureValue)}
              </div>
            </div>
          </div>

          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={projection.series}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E6DF" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#68746D' }} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#68746D' }}
                  tickFormatter={(v) =>
                    v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v / 1000}k`
                  }
                />
                <Tooltip
                  formatter={(value: number) => formatINR(value)}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E6DF', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="futureValue"
                  name="Hypothetical future value"
                  stroke="#103E32"
                  fill="#91EFBC"
                  fillOpacity={0.55}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="contributed"
                  name="Principal contributed"
                  stroke="#082D23"
                  fill="#103E32"
                  fillOpacity={0.35}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Financial Education */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-[#103E32]" />
          <h2 className="font-editorial text-lg text-[#17231D]">Wealth building essentials</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {EDUCATIONAL_TOPICS.map((t) => (
            <div key={t.title} className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-3">
              <h3 className="text-xs font-bold text-[#103E32]">{t.title}</h3>
              <p className="text-[11px] text-[#68746D] mt-1 leading-relaxed">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Educational Stock Research Concept (Explicitly labelled sample figures) */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-lg text-[#17231D] flex items-center gap-1.5">
            <LineIcon className="w-4 h-4 text-[#103E32]" />
            Paper-trading concept
          </h2>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E6EFE3] text-[#103E32]">
            Sample educational metrics
          </span>
        </div>
        <p className="text-[11px] text-[#68746D]">
          Illustrative watchlist figures for educational orientation — not live market prices or personalised investment recommendations.
        </p>

        <div className="divide-y divide-[#E2E6DF]">
          {STOCK_WATCHLIST_SAMPLE.map((s) => (
            <div key={s.symbol} className="py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#17231D]">{s.symbol}</div>
                <div className="text-[11px] text-[#68746D] truncate">{s.name}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] font-semibold text-[#103E32] tabular-nums">{s.pe}</div>
                <div className="text-[10px] text-[#68746D]">{s.note}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#FFF2EE] border border-[#F6D3C9] p-3 text-[11px] text-[#17231D] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-[#B93822] shrink-0 mt-0.5" />
          <span>
            PaisaPilot does not execute real securities trades or provide SEBI-regulated investment advice.
          </span>
        </div>
      </section>

      {/* NEW GOAL BOTTOM SHEET */}
      <BottomSheet
        open={goalSheetOpen}
        onClose={() => setGoalSheetOpen(false)}
        title="Create savings goal"
        subtitle="Track progress toward your personal milestones"
      >
        <form onSubmit={handleCreateGoal} className="space-y-3">
          <input
            type="text"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            placeholder="Goal name (e.g. Education Fund)"
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 text-sm"
            required
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={goalCat}
              onChange={(e) => setGoalCat(e.target.value as SavingsGoal['category'])}
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
            >
              <option value="emergency">Emergency fund</option>
              <option value="education">Education</option>
              <option value="travel">Vacation</option>
              <option value="gadget">Laptop / Tech</option>
              <option value="home">Home down payment</option>
            </select>
            <input
              type="number"
              min={1000}
              step={1000}
              value={goalTarget}
              onChange={(e) => setGoalTarget(Number(e.target.value) || 0)}
              placeholder="Target ₹"
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              min={0}
              step={500}
              value={goalSaved}
              onChange={(e) => setGoalSaved(Number(e.target.value) || 0)}
              placeholder="Starting saved ₹"
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs tabular-nums"
            />
            <input
              type="number"
              min={1}
              max={120}
              value={goalMonths}
              onChange={(e) => setGoalMonths(Number(e.target.value) || 12)}
              placeholder="Months"
              className="min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Save goal
          </button>
        </form>
      </BottomSheet>

      {/* ALLOCATE AVAILABLE MONEY TO GOAL BOTTOM SHEET */}
      <BottomSheet
        open={allocateSheetOpen}
        onClose={() => {
          setAllocateSheetOpen(false);
          setAllocMsg(null);
        }}
        title="Allocate unused budget to goal"
        subtitle="Moves money out of discretionary budget into Protected Savings (no double-counting)"
      >
        <form onSubmit={handleAllocate} className="space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Source budget category</span>
            <select
              value={allocFromCat}
              onChange={(e) => setAllocFromCat(e.target.value)}
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
            >
              {budgetOverview.discretionarySummaries.map((s) => (
                <option key={s.category.id} value={s.category.id}>
                  {s.category.name} ({formatINR(Math.max(0, s.remaining))} available)
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Destination goal</span>
            <select
              value={allocToGoalId}
              onChange={(e) => setAllocToGoalId(e.target.value)}
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-xs font-medium"
            >
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({formatINR(g.savedAmount)} / {formatINR(g.targetAmount)})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Amount (₹)</span>
            <input
              type="number"
              min={1}
              step={1}
              value={allocAmount}
              onChange={(e) => setAllocAmount(Number(e.target.value) || 0)}
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
            />
          </label>
          {allocMsg && <p className="text-xs font-medium text-[#103E32]">{allocMsg}</p>}
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Confirm transfer to goal
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
