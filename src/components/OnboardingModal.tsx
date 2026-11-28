import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PAYMENT_METHODS } from '../data/merchants';
import { BudgetCategory } from '../types';
import { formatINR } from '../utils/format';
import { Wordmark } from './Wordmark';

const MEMBERSHIPS = [
  'Amazon Prime',
  'BigBasket bbstar',
  'Swiggy One',
  'Flipkart Plus',
  'Zepto Pass',
];

export const OnboardingModal: React.FC = () => {
  const { state, completeOnboarding, setShowOnboarding, resetDemoData } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [name, setName] = useState(state.profile.name);
  const [monthlyIncome, setMonthlyIncome] = useState(state.profile.monthlyIncome);
  const [salaryDate, setSalaryDate] = useState(state.profile.salaryDate);
  const [fixedExpenses, setFixedExpenses] = useState(state.profile.fixedExpenses);
  const [savingsCommitment, setSavingsCommitment] = useState(state.profile.savingsCommitment);

  const [budgets, setBudgets] = useState<BudgetCategory[]>(() =>
    state.budgets.map((b) => ({ ...b }))
  );
  const [newCatName, setNewCatName] = useState('');
  const [newCatAmount, setNewCatAmount] = useState(2000);

  const [ownedPayments, setOwnedPayments] = useState<string[]>(
    state.profile.ownedPaymentMethodIds
  );
  const [memberships, setMemberships] = useState<string[]>(state.profile.memberships);

  if (!state.showOnboarding) return null;

  const totalAllocated = budgets.reduce((s, b) => s + b.allocated, 0);
  const diff = monthlyIncome - totalAllocated;

  const syncFixedAndSavings = (newFixed: number, newSavings: number) => {
    setFixedExpenses(newFixed);
    setSavingsCommitment(newSavings);
    setBudgets((prev) =>
      prev.map((b) => {
        if (b.id === 'rent_bills') return { ...b, allocated: Math.max(0, newFixed) };
        if (b.id === 'emergency_savings') return { ...b, allocated: Math.max(0, newSavings) };
        return b;
      })
    );
  };

  const togglePayment = (id: string) => {
    setOwnedPayments((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleMembership = (m: string) => {
    setMemberships((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const addCustomCat = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    setBudgets((prev) => [
      ...prev,
      {
        id: `custom_${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`,
        name: trimmed,
        allocated: Math.max(0, newCatAmount),
        type: 'discretionary',
        iconKey: 'wallet',
        alertThresholdPct: 80,
        isCustom: true,
      },
    ]);
    setNewCatName('');
  };

  const handleFinish = () => {
    completeOnboarding(
      {
        ...state.profile,
        name: name.trim() || 'Aarav Sharma',
        monthlyIncome: Math.max(1000, monthlyIncome),
        salaryDate: Math.max(1, Math.min(28, salaryDate)),
        fixedExpenses,
        savingsCommitment,
        ownedPaymentMethodIds: ownedPayments.length ? ownedPayments : ['upi'],
        memberships,
        onboardingCompleted: true,
      },
      budgets
    );
  };

  const handleExploreDemo = () => {
    resetDemoData();
    setShowOnboarding(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#082D23]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-xl bg-[#F8F6F0] border border-[#E2E6DF] rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Top bar */}
        <div className="bg-white border-b border-[#E2E6DF] px-5 py-4 flex items-center justify-between">
          <div>
            <Wordmark size="sm" />
            <p className="text-xs text-[#68746D] mt-1">
              Step {step} of 3 • Personalise your rupee plan
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExploreDemo}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#E6EFE3] text-[#103E32] hover:bg-[#d7e6d3] transition-colors"
            >
              Explore demo
            </button>
            <button
              onClick={() => setShowOnboarding(false)}
              className="p-1.5 rounded-lg text-[#68746D] hover:bg-[#F8F6F0]"
              aria-label="Close onboarding"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step indicators */}
        <div className="px-5 pt-4 flex gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-[#103E32]' : 'bg-[#E2E6DF]'
              }`}
            />
          ))}
        </div>

        {/* Step body */}
        <div className="p-5 max-h-[66vh] overflow-y-auto">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-editorial text-2xl text-[#103E32]">
                  Your monthly financial profile
                </h2>
                <p className="text-sm text-[#68746D] mt-1">
                  Tell us your monthly inflow and non-negotiable commitments so we protect savings first.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block bg-white border border-[#E2E6DF] rounded-xl p-3">
                  <span className="text-xs font-medium text-[#68746D]">Your name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full text-sm font-semibold text-[#17231D] focus:outline-none"
                  />
                </label>

                <label className="block bg-white border border-[#E2E6DF] rounded-xl p-3">
                  <span className="text-xs font-medium text-[#68746D]">
                    Monthly income / allowance (₹)
                  </span>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Number(e.target.value) || 0)}
                    className="mt-1 w-full text-sm font-semibold text-[#17231D] tabular-nums focus:outline-none"
                  />
                </label>

                <label className="block bg-white border border-[#E2E6DF] rounded-xl p-3">
                  <span className="text-xs font-medium text-[#68746D]">
                    Salary / allowance credit day (1–28)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={salaryDate}
                    onChange={(e) =>
                      setSalaryDate(Math.max(1, Math.min(28, Number(e.target.value) || 1)))
                    }
                    className="mt-1 w-full text-sm font-semibold text-[#17231D] tabular-nums focus:outline-none"
                  />
                </label>

                <label className="block bg-white border border-[#E2E6DF] rounded-xl p-3">
                  <span className="text-xs font-medium text-[#68746D]">
                    Fixed rent & bills (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={fixedExpenses}
                    onChange={(e) => syncFixedAndSavings(Number(e.target.value) || 0, savingsCommitment)}
                    className="mt-1 w-full text-sm font-semibold text-[#17231D] tabular-nums focus:outline-none"
                  />
                </label>
              </div>

              <label className="block bg-white border border-[#E2E6DF] rounded-xl p-3">
                <span className="text-xs font-medium text-[#68746D]">
                  Protected monthly savings commitment (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={savingsCommitment}
                  onChange={(e) => syncFixedAndSavings(fixedExpenses, Number(e.target.value) || 0)}
                  className="mt-1 w-full text-sm font-semibold text-[#103E32] tabular-nums focus:outline-none"
                />
                <span className="text-[11px] text-[#68746D] mt-1 block">
                  Excluded from daily safe-to-spend balance so you never accidentally spend your savings.
                </span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl text-[#103E32]">
                    Allocate monthly budgets
                  </h2>
                  <p className="text-sm text-[#68746D] mt-0.5">
                    Fine-tune each category or add a custom envelope.
                  </p>
                </div>
                <div
                  className={`text-right px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums ${
                    diff === 0
                      ? 'bg-[#E6EFE3] border-[#91EFBC] text-[#103E32]'
                      : diff > 0
                      ? 'bg-white border-[#E2E6DF] text-[#17231D]'
                      : 'bg-[#FFF2EE] border-[#FF785E]/40 text-[#B93822]'
                  }`}
                >
                  <div>Total: {formatINR(totalAllocated)}</div>
                  <div className="text-[10px] font-medium">
                    {diff === 0
                      ? 'Matches income'
                      : diff > 0
                      ? `${formatINR(diff)} unallocated`
                      : `${formatINR(Math.abs(diff))} over income`}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {budgets.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-white border border-[#E2E6DF] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#17231D] truncate">
                        {cat.name}
                      </div>
                      <div className="text-[11px] text-[#68746D] capitalize">
                        {cat.type === 'savings'
                          ? 'Protected savings'
                          : cat.type === 'fixed'
                          ? 'Fixed expense'
                          : 'Discretionary'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#68746D]">₹</span>
                      <input
                        type="number"
                        min={0}
                        step={250}
                        value={cat.allocated}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setBudgets((prev) =>
                            prev.map((b) => (b.id === cat.id ? { ...b, allocated: val } : b))
                          );
                        }}
                        className="w-24 text-right text-sm font-semibold text-[#17231D] tabular-nums bg-[#F8F6F0] border border-[#E2E6DF] rounded-lg px-2 py-1 focus:outline-none focus:border-[#103E32]"
                      />
                      {cat.isCustom && (
                        <button
                          onClick={() =>
                            setBudgets((prev) => prev.filter((b) => b.id !== cat.id))
                          }
                          className="p-1 text-[#68746D] hover:text-[#FF785E]"
                          aria-label={`Remove ${cat.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add custom category */}
              <div className="bg-[#E6EFE3]/60 border border-[#E2E6DF] rounded-xl p-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Custom category (e.g. Books, Pets)"
                  className="flex-1 min-w-[140px] bg-white border border-[#E2E6DF] rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  step={250}
                  value={newCatAmount}
                  onChange={(e) => setNewCatAmount(Number(e.target.value) || 0)}
                  className="w-24 bg-white border border-[#E2E6DF] rounded-lg px-2.5 py-1.5 text-sm tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomCat}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#103E32] text-white text-xs font-semibold hover:bg-[#082D23]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-editorial text-2xl text-[#103E32]">
                  Payment preferences
                </h2>
                <p className="text-sm text-[#68746D] mt-1">
                  Select cards & apps you hold so PaisaPilot ranks real instant offers for your wallet.
                </p>
              </div>

              <div className="bg-[#E6EFE3] border border-[#91EFBC]/50 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#103E32]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  We never ask for card numbers, CVV, PINs, or bank passwords. Selection is used strictly for offer matching.
                </span>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#68746D] mb-2">
                  Cards & UPI
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PAYMENT_METHODS.map((pm) => {
                    const selected = ownedPayments.includes(pm.id);
                    return (
                      <button
                        type="button"
                        key={pm.id}
                        onClick={() => togglePayment(pm.id)}
                        className={`text-left rounded-xl p-3 border transition-all flex items-start justify-between gap-2 ${
                          selected
                            ? 'bg-white border-[#103E32] shadow-xs'
                            : 'bg-white/60 border-[#E2E6DF] opacity-75'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <CreditCard className="w-4 h-4 mt-0.5 text-[#103E32] shrink-0" />
                          <div>
                            <div className="text-sm font-semibold text-[#17231D]">
                              {pm.shortName}
                            </div>
                            <div className="text-[11px] text-[#68746D]">{pm.tagline}</div>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-[#103E32] text-white'
                              : 'border border-[#E2E6DF] bg-[#F8F6F0]'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#68746D] mb-2">
                  Merchant memberships
                </h3>
                <div className="flex flex-wrap gap-2">
                  {MEMBERSHIPS.map((m) => {
                    const active = memberships.includes(m);
                    return (
                      <button
                        type="button"
                        key={m}
                        onClick={() => toggleMembership(m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#103E32] text-white border-[#103E32]'
                            : 'bg-white text-[#17231D] border-[#E2E6DF]'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="bg-white border-t border-[#E2E6DF] px-5 py-3.5 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#68746D] hover:text-[#17231D]"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <span className="text-xs text-[#68746D]">Local demo persistence</span>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#103E32] text-white text-sm font-semibold hover:bg-[#082D23] transition-colors"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#103E32] text-white text-sm font-semibold hover:bg-[#082D23] transition-colors"
            >
              Save & Launch PaisaPilot <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
