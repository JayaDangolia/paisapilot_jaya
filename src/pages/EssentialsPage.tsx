import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  Minus,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRODUCTS } from '../data/catalog';
import { BasketStrategyResult, StrategyId } from '../engines/pricingEngine';
import { CheckoutDraft, DeliveryPreference, RecurringFrequency } from '../types';
import { formatDateShort, formatINR, formatUnitPrice } from '../utils/format';
import { ProductImage } from '../components/ProductImage';
import { MerchantBadge } from '../components/MerchantBadge';
import { BottomSheet } from '../components/BottomSheet';

const DELIVERY_PREF_OPTIONS: { id: DeliveryPreference; label: string }[] = [
  { id: 'under_20_min', label: 'Under 20 mins' },
  { id: 'same_day', label: 'Same day' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'lowest_price', label: 'Lowest price' },
];

export const EssentialsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    isActualMobileDevice,
    isMobileViewport,
    budgetOverview,
    basketOptimisation,
    addToBasket,
    removeFromBasket,
    updateBasketItem,
    setBasketFrequency,
    setDeliveryPreference,
    saveCurrentBasketSnapshot,
    loadBasketSnapshot,
    startCheckout,
    trackEvent,
  } = useApp();

  const [selectedStrategyId, setSelectedStrategyId] = useState<StrategyId | null>(null);
  const [strategySheetOpen, setStrategySheetOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const strategies = basketOptimisation.strategies;
  const activeStrategy: BasketStrategyResult | null = useMemo(() => {
    if (!strategies.length) return null;
    if (selectedStrategyId) {
      const found = strategies.find((s) => s.id === selectedStrategyId);
      if (found) return found;
    }
    return basketOptimisation.recommended ?? strategies[0];
  }, [strategies, selectedStrategyId, basketOptimisation.recommended]);

  const groceryBudget = budgetOverview.categorySummaries.find(
    (c) => c.category.id === 'groceries'
  );

  const fastestStrategy = strategies.find((s) => s.id === 'fastest_delivery');
  const waitSaveDiff =
    fastestStrategy && activeStrategy && activeStrategy.id !== 'fastest_delivery'
      ? Math.max(0, fastestStrategy.finalPayable - activeStrategy.finalPayable)
      : 0;

  const handleOptimiseClick = () => {
    setSelectedStrategyId(basketOptimisation.recommended?.id ?? null);
    setStrategySheetOpen(true);
    trackEvent('basket_optimised', {
      itemCount: state.basket.length,
      savings: basketOptimisation.recommended?.totalSavingsVsUsual ?? 0,
    });
  };

  const handleCheckout = () => {
    if (!activeStrategy) return;
    const draft: CheckoutDraft = {
      source: 'essentials',
      title: 'Monthly Essentials Basket',
      strategyLabel: activeStrategy.title,
      budgetCategoryId: 'groceries',
      productCategory: 'groceries',
      items: activeStrategy.lines.map((l) => ({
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
      merchantSplit: activeStrategy.merchantLegs.map((leg) => ({
        merchantId: leg.merchantId,
        subtotal: leg.subtotal,
        deliveryFee: leg.deliveryFee,
        handlingFee: leg.handlingFee,
        etaLabel: leg.etaLabel,
        itemCount: leg.itemCount,
      })),
      usualTotal: activeStrategy.usualTotal,
      itemsTotal: activeStrategy.itemsTotal,
      deliveryTotal: activeStrategy.deliveryTotal,
      handlingTotal: activeStrategy.handlingTotal,
      deliverySavings: activeStrategy.deliverySavings,
      bulkSavings: 0,
      idempotencyKey: `ess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    startCheckout(draft);
    navigate('/checkout');
  };

  const handleSaveBasket = () => {
    saveCurrentBasketSnapshot();
    setSavedNotice('Basket saved to recurring snapshots.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const addableProducts = PRODUCTS.filter(
    (p) =>
      p.category !== 'electronics' &&
      (!addSearch.trim() ||
        p.name.toLowerCase().includes(addSearch.toLowerCase()) ||
        p.brand.toLowerCase().includes(addSearch.toLowerCase()))
  );

  const usualTotal = state.basket.reduce((s, i) => s + i.usualUnitPrice * i.quantity, 0);
  const savingsPct =
    activeStrategy && activeStrategy.usualTotal > 0
      ? Math.round((activeStrategy.totalSavingsVsUsual / activeStrategy.usualTotal) * 100)
      : 0;

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-4 pb-28">
      {/* Compact Native Back Header */}
      <header className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D] hover:bg-white"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32] truncate">
              Monthly Essentials
            </h1>
            <p className="text-[11px] text-[#68746D] truncate">
              Simulated sample prices across 6 platforms
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveBasket}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E2E6DF] text-[#103E32] text-xs font-semibold hover:border-[#103E32]/40 shrink-0"
        >
          <Bookmark className="w-3.5 h-3.5" /> Save
        </button>
      </header>

      {/* Soft Sage Grocery Budget & Savings Summary Card (Matches Design Reference) */}
      {activeStrategy && (
        <section className="rounded-2xl bg-white border border-[#E2E6DF] overflow-hidden shadow-2xs">
          {groceryBudget && (
            <div className="bg-[#E6EFE3]/85 px-4 py-3 flex items-center justify-between gap-2 border-b border-[#E2E6DF]">
              <div>
                <div className="text-[11px] text-[#68746D]">Grocery budget</div>
                <div className="text-xl font-bold text-[#103E32] tabular-nums">
                  {formatINR(groceryBudget.category.allocated)}
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#91EFBC]/55 text-[#082D23] tabular-nums">
                {formatINR(groceryBudget.remaining)} left
              </span>
            </div>
          )}

          <div className="p-4 space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-[#68746D]">
              <span>Usual basket</span>
              <span className="font-semibold text-[#17231D] line-through">
                {formatINR(activeStrategy.usualTotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#68746D]">
              <span>Optimised items</span>
              <span className="font-semibold text-[#17231D]">
                {formatINR(activeStrategy.itemsTotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#006B45] font-medium">
              <span>Instant discount</span>
              <span>-{formatINR(activeStrategy.instantDiscount)}</span>
            </div>
            <div className="pt-2 border-t border-[#E2E6DF] flex justify-between items-baseline">
              <span className="text-sm font-bold text-[#17231D]">Final payable</span>
              <span className="text-xl font-bold text-[#103E32]">
                {formatINR(activeStrategy.finalPayable)}
              </span>
            </div>
            <div className="rounded-xl bg-[#E6EFE3] px-3 py-2 flex items-center justify-between text-xs font-bold text-[#103E32]">
              <span>Potential savings</span>
              <span>
                You save {formatINR(activeStrategy.totalSavingsVsUsual)} ({savingsPct}%)
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Horizontally Scrollable Delivery Preferences + Frequency */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#68746D]">
            Delivery preference
          </span>
          <select
            value={state.basketFrequency}
            onChange={(e) => setBasketFrequency(e.target.value as RecurringFrequency)}
            aria-label="Recurring frequency"
            className="bg-white border border-[#E2E6DF] rounded-lg px-2.5 py-1 text-xs font-semibold text-[#17231D]"
          >
            <option value="monthly">Monthly</option>
            <option value="biweekly">Biweekly</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {DELIVERY_PREF_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDeliveryPreference(opt.id)}
              className={`shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                state.profile.deliveryPreference === opt.id
                  ? 'bg-[#103E32] text-white border-[#103E32]'
                  : 'bg-white text-[#17231D] border-[#E2E6DF] hover:border-[#103E32]/40'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Dynamic Wait & Save Insight */}
      {waitSaveDiff > 0 && fastestStrategy && activeStrategy && (
        <section className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] p-3.5 flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-[#103E32] shrink-0 mt-0.5" />
          <div className="text-xs text-[#17231D] leading-relaxed">
            <span className="font-bold text-[#103E32]">
              Wait & Save {formatINR(waitSaveDiff)}
            </span>{' '}
            by choosing {activeStrategy.maxEtaLabel} ({formatINR(activeStrategy.finalPayable)}) over{' '}
            {fastestStrategy.maxEtaLabel} ({formatINR(fastestStrategy.finalPayable)}) on the same{' '}
            {state.basket.length}-item basket after fees & best eligible instant card offers.
          </div>
        </section>
      )}

      {savedNotice && (
        <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] px-3.5 py-2 text-xs font-medium text-[#103E32] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedNotice}
        </div>
      )}

      {/* Strategy Preview Pill + Open Bottom Sheet */}
      {activeStrategy && (
        <button
          type="button"
          onClick={handleOptimiseClick}
          className="w-full text-left bg-white border border-[#E2E6DF] rounded-2xl p-3.5 hover:border-[#103E32]/40 transition-colors flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#103E32] flex items-center gap-1.5 flex-wrap">
                <span>{activeStrategy.title}</span>
                {activeStrategy.recommended && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E6EFE3]">Recommended</span>
                )}
              </div>
              <div className="text-[11px] text-[#68746D] truncate mt-0.5">
                {activeStrategy.subtitle} • Compare all {strategies.length} strategies
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#68746D] shrink-0" />
        </button>
      )}

      {/* Monthly Shopping Basket Items */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-lg text-[#17231D]">
              Monthly basket ({state.basket.length} items)
            </h2>
            <p className="text-[11px] text-[#68746D] tabular-nums">
              Usual baseline: {formatINR(usualTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddSheetOpen(true)}
            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold hover:bg-[#d7e6d3]"
          >
            <Plus className="w-3.5 h-3.5" /> Add item
          </button>
        </div>

        {state.basket.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-xs text-[#68746D]">Your monthly basket is empty.</p>
            <button
              onClick={() => setAddSheetOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#103E32] text-white text-xs font-semibold"
            >
              Add monthly essentials
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6DF]">
            {state.basket.map((item) => {
              const product = PRODUCTS.find((p) => p.id === item.productId);
              const lineMatch = activeStrategy?.lines.find((l) => l.basketItemId === item.id);
              const optUnit = lineMatch?.unitPrice ?? item.usualUnitPrice;
              const usualLine = item.usualUnitPrice * item.quantity;
              const optLine = optUnit * item.quantity;

              return (
                <div key={item.id} className="py-3 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-start gap-3">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      productId={item.productId}
                      category={product?.category ?? 'groceries'}
                      className="w-14 h-14"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <button
                            onClick={() => navigate(`/product/${item.productId}`)}
                            className="text-[13px] font-semibold text-[#17231D] hover:text-[#103E32] text-left leading-snug"
                          >
                            {item.name}
                          </button>
                          <div className="text-[11px] text-[#68746D] mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{item.packSize}</span>
                            <span>•</span>
                            <span className="tabular-nums">
                              {formatUnitPrice(optUnit, item.unitAmount, item.unitLabel)}
                            </span>
                            {lineMatch && <MerchantBadge merchantId={lineMatch.merchantId} compact />}
                          </div>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <div className="text-sm font-bold text-[#103E32]">
                            {formatINR(optLine)}
                          </div>
                          {usualLine > optLine && (
                            <div className="text-[11px] text-[#68746D] line-through">
                              {formatINR(usualLine)}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Controls Row (44px accessible targets, clean wrapping) */}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="inline-flex items-center border border-[#E2E6DF] rounded-xl bg-[#F8F6F0]">
                            <button
                              type="button"
                              onClick={() =>
                                item.quantity > 1
                                  ? updateBasketItem(item.id, { quantity: item.quantity - 1 })
                                  : removeFromBasket(item.id)
                              }
                              className="w-9 h-9 flex items-center justify-center text-[#17231D] hover:bg-white rounded-l-xl"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2 text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateBasketItem(item.id, { quantity: item.quantity + 1 })
                              }
                              className="w-9 h-9 flex items-center justify-center text-[#17231D] hover:bg-white rounded-r-xl"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              updateBasketItem(item.id, { isEssential: !item.isEssential })
                            }
                            className={`min-h-[34px] text-[11px] px-2.5 py-1 rounded-lg border font-medium ${
                              item.isEssential
                                ? 'bg-[#E6EFE3] border-[#103E32]/25 text-[#103E32]'
                                : 'bg-white border-[#E2E6DF] text-[#68746D]'
                            }`}
                          >
                            {item.isEssential ? 'Essential' : 'Optional'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateBasketItem(item.id, {
                                allowSubstitution: !item.allowSubstitution,
                              })
                            }
                            className={`min-h-[34px] text-[11px] px-2.5 py-1 rounded-lg border font-medium ${
                              item.allowSubstitution
                                ? 'bg-white border-[#E2E6DF] text-[#17231D]'
                                : 'bg-[#FFF2EE] border-[#FF785E]/30 text-[#B93822]'
                            }`}
                          >
                            {item.allowSubstitution ? 'Sub ok' : 'Exact brand'}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromBasket(item.id)}
                          className="w-9 h-9 flex items-center justify-center text-[#68746D] hover:text-[#FF785E]"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Saved Baskets */}
        {state.savedBaskets.length > 0 && (
          <div className="pt-3 border-t border-[#E2E6DF] space-y-2">
            <div className="text-[11px] font-semibold text-[#68746D]">
              Reorder saved baskets
            </div>
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              {state.savedBaskets.slice(0, 3).map((snap) => (
                <button
                  key={snap.id}
                  type="button"
                  onClick={() => {
                    loadBasketSnapshot(snap.id);
                    setSavedNotice(`Loaded "${snap.name}"`);
                    setTimeout(() => setSavedNotice(null), 2500);
                  }}
                  className="shrink-0 text-left px-3 py-2 rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] hover:border-[#103E32]/40 text-xs"
                >
                  <div className="font-semibold text-[#17231D]">{snap.name}</div>
                  <div className="text-[10px] text-[#68746D] tabular-nums">
                    {snap.items.length} items • {formatDateShort(snap.savedAt)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Sticky Bottom Purchase Panel (Zero overlap — no bottom tab bar on /essentials) */}
      {activeStrategy && (
        <div
          className={`${
            isActualMobileDevice
              ? 'fixed bottom-0 left-0 right-0 w-full max-w-[100vw] box-border px-4 pt-3 pb-3 bg-white/95 backdrop-blur-xs border-t border-[#E2E6DF] safe-bottom'
              : isMobileViewport
              ? 'sticky bottom-0 -mx-4 px-4 pt-3 pb-3 bg-white/95 backdrop-blur-xs border-t border-[#E2E6DF]'
              : 'sticky bottom-4 bg-white border border-[#E2E6DF] rounded-2xl p-4 shadow-lg'
          } flex items-center justify-between gap-2.5 z-20`}
        >
          <div className="min-w-0">
            <div className="text-[11px] text-[#68746D]">Final total</div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-lg font-bold text-[#103E32] tabular-nums">
                {formatINR(activeStrategy.finalPayable)}
              </span>
              <span className="text-xs font-semibold text-[#103E32] bg-[#E6EFE3] px-2 py-0.5 rounded-md tabular-nums">
                You save {formatINR(activeStrategy.totalSavingsVsUsual)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            className="min-h-[46px] px-4 sm:px-5 py-2.5 rounded-xl bg-[#103E32] text-white text-xs sm:text-sm font-semibold hover:bg-[#082D23] transition-colors inline-flex items-center gap-1.5 shrink-0"
          >
            <span>Review & Checkout</span>
            <ArrowRight className="w-4 h-4 text-[#91EFBC]" />
          </button>
        </div>
      )}

      {/* Basket Strategies Bottom Sheet */}
      <BottomSheet
        open={strategySheetOpen}
        onClose={() => setStrategySheetOpen(false)}
        title="Basket optimisation strategies"
        subtitle="Accounts for delivery charges, minimum order values, and instant card offers"
      >
        <div className="space-y-3">
          {strategies.map((strat) => {
            const isSelected = activeStrategy?.id === strat.id;
            return (
              <button
                key={strat.id}
                type="button"
                onClick={() => {
                  setSelectedStrategyId(strat.id);
                  setStrategySheetOpen(false);
                }}
                className={`w-full text-left rounded-2xl p-3.5 border transition-all ${
                  isSelected
                    ? 'bg-white border-[#103E32] ring-1 ring-[#103E32]'
                    : 'bg-white border-[#E2E6DF] hover:border-[#103E32]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#17231D]">{strat.title}</span>
                      {strat.recommended && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#103E32] text-[#91EFBC]">
                          Recommended
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#68746D] mt-0.5">{strat.subtitle}</div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-base font-bold text-[#103E32]">
                      {formatINR(strat.finalPayable)}
                    </div>
                    <div className="text-[11px] font-medium text-[#68746D]">
                      Save {formatINR(strat.totalSavingsVsUsual)}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#E2E6DF] grid grid-cols-3 gap-2 text-[11px] text-[#68746D] tabular-nums">
                  <div>
                    Items: <strong className="text-[#17231D]">{formatINR(strat.itemsTotal)}</strong>
                  </div>
                  <div>
                    Fees:{' '}
                    <strong className="text-[#17231D]">
                      {strat.deliveryTotal + strat.handlingTotal === 0
                        ? '₹0 Free'
                        : formatINR(strat.deliveryTotal + strat.handlingTotal)}
                    </strong>
                  </div>
                  <div>
                    Card off:{' '}
                    <strong className="text-[#103E32]">-{formatINR(strat.instantDiscount)}</strong>
                  </div>
                </div>

                {strat.explanation && (
                  <div className="mt-2 text-[11px] text-[#17231D] bg-[#F8F6F0] rounded-lg p-2 border border-[#E2E6DF] flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-[#103E32] shrink-0 mt-0.5" />
                    <span>{strat.explanation}</span>
                  </div>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setSelectedStrategyId(basketOptimisation.recommended?.id ?? null);
              setStrategySheetOpen(false);
            }}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Use recommended strategy
          </button>
        </div>
      </BottomSheet>

      {/* Add Item Bottom Sheet */}
      <BottomSheet
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        title="Add to monthly basket"
        subtitle="Choose groceries, personal care, or household essentials"
      >
        <div className="space-y-3">
          <input
            type="text"
            value={addSearch}
            onChange={(e) => setAddSearch(e.target.value)}
            placeholder="Filter essentials by name or brand..."
            className="w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#103E32]"
          />
          <div className="divide-y divide-[#E2E6DF] bg-white border border-[#E2E6DF] rounded-2xl px-3">
            {addableProducts.map((p) => {
              const best = p.listings
                .filter((l) => l.inStock)
                .sort((a, b) => a.listedPrice - b.listedPrice)[0];
              return (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductImage
                      src={p.image}
                      alt={p.name}
                      productId={p.id}
                      category={p.category}
                      className="w-10 h-10"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#17231D] truncate">{p.name}</div>
                      <div className="text-[11px] text-[#68746D]">
                        {p.packSize} • Best {best ? formatINR(best.listedPrice) : formatINR(p.usualPrice)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addToBasket({
                        id: `basket-${p.id}`,
                        productId: p.id,
                        name: p.name,
                        brand: p.brand,
                        packSize: p.packSize,
                        unitAmount: p.unitAmount,
                        unitLabel: p.unitLabel,
                        image: p.image,
                        quantity: 1,
                        usualUnitPrice: p.usualPrice,
                        isEssential: true,
                        allowSubstitution: true,
                      });
                      setAddSheetOpen(false);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E6EFE3] text-[#103E32] text-xs font-semibold hover:bg-[#d7e6d3] shrink-0"
                  >
                    Add
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
