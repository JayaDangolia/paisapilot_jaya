import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MERCHANTS, MERCHANT_LIST, PAYMENT_METHODS } from '../data/merchants';
import { calculateBestPaymentOption } from '../engines/pricingEngine';
import { MerchantId, ProductCategory } from '../types';
import { formatINR } from '../utils/format';

export const OffersPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, basketOptimisation, updateProfile, trackEvent } = useApp();

  const defaultMerchant: MerchantId =
    basketOptimisation.recommended?.merchantLegs[0]?.merchantId ?? 'bigbasket';
  const defaultAmount = basketOptimisation.recommended?.itemsTotal ?? 4350;

  const [simMerchant, setSimMerchant] = useState<MerchantId>(defaultMerchant);
  const [simAmount, setSimAmount] = useState<number>(defaultAmount);
  const [simCategory, setSimCategory] = useState<ProductCategory>('groceries');
  const [selectedMethodId, setSelectedMethodId] = useState<string | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<'all_offers' | 'my_cards'>('all_offers');

  const rec = useMemo(() => {
    const info = MERCHANTS[simMerchant];
    const deliveryFee = simAmount >= info.minOrderForFreeDelivery ? 0 : info.baseDeliveryFee;
    return calculateBestPaymentOption({
      merchantSubtotals: { [simMerchant]: simAmount },
      deliveryAndHandlingTotal: deliveryFee + info.handlingFee,
      categories: [simCategory],
      ownedPaymentIds: state.profile.ownedPaymentMethodIds,
      selectedPaymentMethodId: selectedMethodId,
    });
  }, [simMerchant, simAmount, simCategory, state.profile.ownedPaymentMethodIds, selectedMethodId]);

  const toggleOwned = (id: string) => {
    const current = state.profile.ownedPaymentMethodIds;
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    updateProfile({ ownedPaymentMethodIds: next.length ? next : ['upi'] });
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D]"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32] truncate">
              Card & payment offers
            </h1>
            <p className="text-[11px] text-[#68746D] truncate">
              Sample offer rules — not live bank terms
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate('/essentials')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#103E32] text-white text-xs font-semibold shrink-0"
        >
          Apply to basket
        </button>
      </header>

      {/* Privacy Notice */}
      <div className="bg-[#E6EFE3] border border-[#91EFBC]/60 rounded-xl px-3.5 py-2.5 text-xs text-[#103E32] flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>
          Simulated wallet: select card types you hold without entering real card numbers or CVVs.
        </span>
      </div>

      {/* All Offers / My Cards Segmented Tabs */}
      <div className="grid grid-cols-2 bg-white border border-[#E2E6DF] rounded-xl p-1">
        <button
          type="button"
          onClick={() => setActiveTab('all_offers')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'all_offers'
              ? 'bg-[#103E32] text-white'
              : 'text-[#68746D] hover:text-[#17231D]'
          }`}
        >
          All Offers
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('my_cards')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'my_cards'
              ? 'bg-[#103E32] text-white'
              : 'text-[#68746D] hover:text-[#17231D]'
          }`}
        >
          My Cards ({state.profile.ownedPaymentMethodIds.length})
        </button>
      </div>

      {/* Horizontal Visual Payment Card Carousel */}
      {activeTab === 'my_cards' && (
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68746D]">
            Tap a card to recalculate total
          </h2>
          <span className="text-[11px] text-[#68746D]">Sample illustrations</span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {PAYMENT_METHODS.map((pm) => {
            const owned = state.profile.ownedPaymentMethodIds.includes(pm.id);
            const active = rec.bestMethod.id === pm.id;
            const bestEval = rec.allEvaluations.find(
              (e) => e.paymentMethod.id === pm.id && e.eligible
            );

            return (
              <div
                key={pm.id}
                onClick={() => {
                  if (!owned) return;
                  setSelectedMethodId(pm.id);
                  trackEvent('payment_offer_selected', { paymentMethodId: pm.id });
                }}
                className={`shrink-0 w-[236px] rounded-2xl p-4 text-white flex flex-col justify-between min-h-[146px] cursor-pointer transition-all relative overflow-hidden ${
                  active ? 'ring-2 ring-[#103E32] ring-offset-2 ring-offset-[#F8F6F0]' : ''
                } ${!owned ? 'opacity-50' : ''}`}
                style={{ backgroundColor: pm.accentColor }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-white/85">{pm.bank}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/15">
                    {active ? 'Best match' : pm.network}
                  </span>
                </div>

                {/* Decorative chip + masked demo placeholder */}
                <div className="my-2 flex items-center gap-2.5">
                  <div className="w-7 h-5 rounded bg-amber-200/85 border border-amber-100/50" />
                  <span className="text-[11px] tracking-widest text-white/75 font-mono">
                    DEMO ••••
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{pm.shortName}</div>
                    <div className="text-[10px] text-[#91EFBC] font-semibold">
                      {bestEval
                        ? bestEval.instantDiscount > 0
                          ? `Instant -${formatINR(bestEval.instantDiscount)}`
                          : `Cashback +${formatINR(bestEval.expectedCashback)}`
                        : 'Standard rate'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleOwned(pm.id);
                    }}
                    className="text-[10px] font-semibold px-2 py-1 rounded bg-white/15 hover:bg-white/25"
                  >
                    {owned ? 'Owned' : '+ Add'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* Simulator Controls & Live Calculation Output */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3.5">
        <div className="grid grid-cols-3 gap-2">
          <label className="block">
            <span className="text-[10px] font-semibold text-[#68746D]">Merchant</span>
            <select
              value={simMerchant}
              onChange={(e) => setSimMerchant(e.target.value as MerchantId)}
              className="mt-1 w-full min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2 py-1.5 text-xs font-medium"
            >
              {MERCHANT_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] font-semibold text-[#68746D]">Category</span>
            <select
              value={simCategory}
              onChange={(e) => setSimCategory(e.target.value as ProductCategory)}
              className="mt-1 w-full min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2 py-1.5 text-xs font-medium"
            >
              <option value="groceries">Groceries</option>
              <option value="household">Household</option>
              <option value="personal_care">Personal care</option>
              <option value="electronics">Electronics</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] font-semibold text-[#68746D]">Cart (₹)</span>
            <input
              type="number"
              min={100}
              step={100}
              value={simAmount}
              onChange={(e) => setSimAmount(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 py-1.5 text-xs font-bold tabular-nums"
            />
          </label>
        </div>

        <div className="rounded-2xl bg-[#103E32] text-white p-4 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[11px] text-[#C7D7CE]">Final checkout amount</div>
              <div className="text-2xl font-bold tabular-nums">{formatINR(rec.finalPayable)}</div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[#91EFBC]">Instant discount</div>
              <div className="text-xl font-bold text-[#91EFBC] tabular-nums">
                -{formatINR(rec.instantDiscount)}
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-white/15 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
            <div>
              <span className="text-[#C7D7CE] block">Original</span>
              <strong>{formatINR(rec.originalPayable)}</strong>
            </div>
            <div>
              <span className="text-[#C7D7CE] block">Future cashback</span>
              <strong>+{formatINR(rec.expectedCashback)}</strong>
            </div>
            <div className="text-right">
              <span className="text-[#C7D7CE] block">Net effective</span>
              <strong className="text-[#91EFBC]">{formatINR(rec.effectiveNetCost)}</strong>
            </div>
          </div>
        </div>

        <div className="text-xs text-[#17231D] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl p-3 flex items-start gap-2">
          <Info className="w-4 h-4 text-[#103E32] shrink-0 mt-0.5" />
          <div>
            <strong>Why {rec.bestMethod.shortName} is recommended:</strong> {rec.explanation}
          </div>
        </div>
      </section>

      {/* Offer Rules Ledger */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-lg text-[#17231D]">Sample offer eligibility</h2>
          <span className="text-[11px] text-[#68746D]">Simulated rules</span>
        </div>

        <div className="space-y-2">
          {rec.allEvaluations.map((ev) => (
            <div
              key={ev.offer.id}
              className={`rounded-xl p-3 border space-y-1 ${
                ev.eligible
                  ? 'bg-[#F8F6F0] border-[#E2E6DF]'
                  : 'bg-white border-[#E2E6DF] opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 min-w-0">
                  <Tag className="w-3.5 h-3.5 text-[#103E32] shrink-0 mt-0.5" />
                  <span className="text-xs font-semibold text-[#17231D]">{ev.offer.title}</span>
                </div>
                <span
                  className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded ${
                    ev.offer.benefitTiming === 'instant'
                      ? 'bg-[#E6EFE3] text-[#103E32]'
                      : 'bg-[#EEF2F6] text-[#1E293B]'
                  }`}
                >
                  {ev.offer.benefitTiming === 'instant' ? 'Instant' : 'Cashback'}
                </span>
              </div>

              <p className="text-[11px] text-[#68746D]">{ev.offer.description}</p>

              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="text-[#68746D]">
                  Min ₹{ev.offer.minTransactionValue.toLocaleString('en-IN')} • Cap ₹
                  {ev.offer.maxDiscountCap} • Exp {ev.offer.expiryDate}
                </span>
                {ev.eligible ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[#103E32] tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {ev.instantDiscount > 0
                      ? `-${formatINR(ev.instantDiscount)}`
                      : `+${formatINR(ev.expectedCashback)}`}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-[#B93822]">
                    <AlertCircle className="w-3 h-3" /> Ineligible
                  </span>
                )}
              </div>
              {!ev.eligible && ev.reason && (
                <p className="text-[10px] text-[#B93822]">{ev.reason}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
