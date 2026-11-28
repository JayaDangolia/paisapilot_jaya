import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MERCHANTS, PAYMENT_METHODS } from '../data/merchants';
import { calculateBestPaymentOption } from '../engines/pricingEngine';
import { MerchantId } from '../types';
import { formatINR } from '../utils/format';
import { MerchantBadge } from '../components/MerchantBadge';
import { ProductImage } from '../components/ProductImage';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    isActualMobileDevice,
    isMobileViewport,
    budgetOverview,
    basketOptimisation,
    confirmDemoOrder,
    startCheckout,
    trackEvent,
  } = useApp();

  const [selectedPaymentId, setSelectedPaymentId] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const draft = state.checkoutDraft;

  const paymentRec = useMemo(() => {
    if (!draft) return null;
    const merchantSubtotals: Partial<Record<MerchantId, number>> = {};
    for (const leg of draft.merchantSplit) {
      merchantSubtotals[leg.merchantId] =
        (merchantSubtotals[leg.merchantId] ?? 0) + leg.subtotal;
    }
    return calculateBestPaymentOption({
      merchantSubtotals,
      deliveryAndHandlingTotal: draft.deliveryTotal + draft.handlingTotal,
      categories: [draft.productCategory],
      ownedPaymentIds: state.profile.ownedPaymentMethodIds,
      selectedPaymentMethodId: selectedPaymentId,
    });
  }, [draft, state.profile.ownedPaymentMethodIds, selectedPaymentId]);

  if (!draft || !paymentRec) {
    const rec = basketOptimisation.recommended;
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#17231D]"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-6 text-center space-y-4">
          <h1 className="font-editorial text-2xl text-[#103E32]">No active checkout draft</h1>
          <p className="text-xs text-[#68746D]">
            Start from Monthly Essentials or any product comparison to review checkout.
          </p>
          <div className="flex flex-col gap-2.5">
            {rec && (
              <button
                onClick={() => {
                  startCheckout({
                    source: 'essentials',
                    title: 'Monthly Essentials Basket',
                    strategyLabel: rec.title,
                    budgetCategoryId: 'groceries',
                    productCategory: 'groceries',
                    items: rec.lines.map((l) => ({
                      productId: l.productId,
                      name: l.name,
                      packSize: l.packSize,
                      quantity: l.quantity,
                      merchantId: l.merchantId,
                      unitPrice: l.unitPrice,
                      usualUnitPrice: l.usualUnitPrice,
                      etaLabel: l.etaLabel,
                      image: l.image,
                    })),
                    merchantSplit: rec.merchantLegs.map((leg) => ({
                      merchantId: leg.merchantId,
                      subtotal: leg.subtotal,
                      deliveryFee: leg.deliveryFee,
                      handlingFee: leg.handlingFee,
                      etaLabel: leg.etaLabel,
                      itemCount: leg.itemCount,
                    })),
                    usualTotal: rec.usualTotal,
                    itemsTotal: rec.itemsTotal,
                    deliveryTotal: rec.deliveryTotal,
                    handlingTotal: rec.handlingTotal,
                    deliverySavings: rec.deliverySavings,
                    bulkSavings: 0,
                    idempotencyKey: `ess-${Date.now()}`,
                  });
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#103E32] text-white text-xs font-semibold"
              >
                Load Monthly Essentials ({formatINR(rec.finalPayable)})
              </button>
            )}
            <button
              onClick={() => navigate('/compare')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold"
            >
              Browse products
            </button>
          </div>
        </div>
      </div>
    );
  }

  const budgetCat = budgetOverview.categorySummaries.find(
    (c) => c.category.id === draft.budgetCategoryId
  );
  const currentCategoryRemaining = budgetCat?.remaining ?? 0;
  const remainingAfterOrder = currentCategoryRemaining - paymentRec.finalPayable;
  const insufficientBudget = remainingAfterOrder < 0;
  const alreadyConfirmed = state.confirmedIdempotencyKeys.includes(draft.idempotencyKey);

  const handleConfirmOrder = () => {
    if (submitting || alreadyConfirmed) return;
    setSubmitting(true);
    const res = confirmDemoOrder({
      paymentMethodId: paymentRec.bestMethod.id,
      paymentMethodName: paymentRec.bestMethod.shortName,
      instantDiscount: paymentRec.instantDiscount,
      expectedCashback: paymentRec.expectedCashback,
      finalPayable: paymentRec.finalPayable,
    });
    navigate(`/order-success?orderId=${encodeURIComponent(res.orderId)}`);
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-4 pb-28">
      {/* Header */}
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
              Review & Checkout
            </h1>
            <p className="text-[11px] text-[#68746D] truncate">{draft.strategyLabel}</p>
          </div>
        </div>
        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-[#E6EFE3] text-[#103E32] shrink-0">
          Demo Checkout
        </span>
      </header>

      {/* Demo Disclosure */}
      <div className="rounded-xl bg-[#FFF2EE] border border-[#F6D3C9] px-3.5 py-2.5 text-xs text-[#17231D] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-[#B93822] shrink-0 mt-0.5" />
        <span>
          <strong>Demo notice:</strong> No actual order, bank debit, or merchant API call is processed. Confirming updates your local PaisaPilot demo budgets.
        </span>
      </div>

      {/* Delivery Address */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-3.5 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#17231D]">Demo delivery address • Home</div>
          <div className="text-[11px] text-[#68746D] mt-0.5">
            {state.profile.name}, Indiranagar 100 Feet Road, Bengaluru 560038
          </div>
        </div>
      </section>

      {/* Merchant Allocation & Items */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm text-[#17231D]">
            Order summary ({draft.items.length} items)
          </h2>
          <span className="text-[11px] text-[#68746D]">{draft.merchantSplit.length} delivery</span>
        </div>

        {draft.merchantSplit.map((leg) => (
          <div
            key={leg.merchantId}
            className="rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-2.5 flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <MerchantBadge merchantId={leg.merchantId} />
              <span className="text-[11px] text-[#68746D] inline-flex items-center gap-1 truncate">
                <Truck className="w-3.5 h-3.5 shrink-0" /> {leg.etaLabel}
              </span>
            </div>
            <span className="font-semibold text-[#17231D] tabular-nums shrink-0">
              {formatINR(leg.subtotal)}
            </span>
          </div>
        ))}

        <div className="divide-y divide-[#E2E6DF]">
          {draft.items.map((item) => (
            <div
              key={`${item.productId}-${item.merchantId}`}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ProductImage
                  src={item.image}
                  alt={item.name}
                  productId={item.productId}
                  className="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17231D] truncate">{item.name}</div>
                  <div className="text-[11px] text-[#68746D]">
                    {item.packSize} × {item.quantity} • {MERCHANTS[item.merchantId].name}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <div className="text-xs font-bold text-[#17231D]">
                  {formatINR(item.unitPrice * item.quantity)}
                </div>
                {item.usualUnitPrice > item.unitPrice && (
                  <div className="text-[10px] text-[#68746D] line-through">
                    {formatINR(item.usualUnitPrice * item.quantity)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Payment Method Selector */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm text-[#17231D] flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-[#103E32]" />
            Payment method
          </h2>
          <span className="text-[11px] text-[#103E32] font-medium">Sample offers</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.filter((pm) =>
            state.profile.ownedPaymentMethodIds.includes(pm.id)
          ).map((pm) => {
            const isSelected = paymentRec.bestMethod.id === pm.id;
            const offerEval = paymentRec.allEvaluations.find(
              (e) => e.paymentMethod.id === pm.id && e.eligible
            );
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => {
                  setSelectedPaymentId(pm.id);
                  trackEvent('payment_offer_selected', { paymentMethodId: pm.id });
                }}
                className={`text-left min-h-[60px] rounded-xl p-2.5 border transition-all ${
                  isSelected
                    ? 'bg-[#E6EFE3]/70 border-[#103E32] ring-1 ring-[#103E32]'
                    : 'bg-[#F8F6F0] border-[#E2E6DF]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#17231D] truncate">{pm.shortName}</span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#103E32] shrink-0" />}
                </div>
                <div className="text-[10px] text-[#103E32] font-medium mt-1 truncate">
                  {offerEval
                    ? offerEval.instantDiscount > 0
                      ? `Instant -${formatINR(offerEval.instantDiscount)}`
                      : `Cashback +${formatINR(offerEval.expectedCashback)}`
                    : 'Standard rate'}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#68746D]">{paymentRec.explanation}</p>
      </section>

      {/* Price Breakdown & Budget Impact */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <h2 className="font-editorial text-lg text-[#17231D]">Price & budget impact</h2>

        <div className="space-y-1.5 text-xs tabular-nums">
          <div className="flex justify-between text-[#68746D]">
            <span>Usual baseline</span>
            <span className="line-through">{formatINR(draft.usualTotal)}</span>
          </div>
          <div className="flex justify-between text-[#17231D]">
            <span>Optimised items</span>
            <span className="font-semibold">{formatINR(draft.itemsTotal)}</span>
          </div>
          <div className="flex justify-between text-[#17231D]">
            <span>Delivery & handling</span>
            <span className="font-semibold">
              {draft.deliveryTotal + draft.handlingTotal === 0
                ? '₹0 Free'
                : formatINR(draft.deliveryTotal + draft.handlingTotal)}
            </span>
          </div>
          <div className="flex justify-between text-[#103E32] font-semibold">
            <span>Instant discount ({paymentRec.bestMethod.shortName})</span>
            <span>-{formatINR(paymentRec.instantDiscount)}</span>
          </div>
          <div className="pt-2 border-t border-[#E2E6DF] flex justify-between items-baseline">
            <span className="text-sm font-bold text-[#17231D]">Final payable</span>
            <span className="text-xl font-bold text-[#103E32]">
              {formatINR(paymentRec.finalPayable)}
            </span>
          </div>
        </div>

        {budgetCat && (
          <div
            className={`rounded-xl p-3.5 border space-y-1.5 text-xs tabular-nums ${
              insufficientBudget
                ? 'bg-[#FFF2EE] border-[#FF785E]/50'
                : 'bg-[#E6EFE3]/70 border-[#91EFBC]'
            }`}
          >
            <div className="flex justify-between">
              <span className="text-[#68746D]">{budgetCat.category.name} budget</span>
              <span className="font-semibold">{formatINR(currentCategoryRemaining)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#68746D]">Final payable</span>
              <span className="font-semibold">-{formatINR(paymentRec.finalPayable)}</span>
            </div>
            <div className="pt-1.5 border-t border-black/10 flex justify-between font-bold">
              <span>Remaining {budgetCat.category.name.toLowerCase()} budget</span>
              <span className={insufficientBudget ? 'text-[#B93822]' : 'text-[#103E32]'}>
                {formatINR(remainingAfterOrder)}
              </span>
            </div>
            {insufficientBudget && (
              <div className="flex items-start gap-1.5 text-[11px] text-[#B93822] pt-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  Exceeds remaining {budgetCat.category.name} budget by{' '}
                  {formatINR(Math.abs(remainingAfterOrder))}.
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Sticky Place Demo Order CTA */}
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
          disabled={submitting || alreadyConfirmed}
          onClick={handleConfirmOrder}
          className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#103E32] text-white text-sm font-semibold hover:bg-[#082D23] disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          <Lock className="w-4 h-4 text-[#91EFBC]" />
          <span>
            {alreadyConfirmed
              ? 'Order already confirmed'
              : `Place demo order • ${formatINR(paymentRec.finalPayable)}`}
          </span>
        </button>
      </div>
    </div>
  );
};
