import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Plus,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { MERCHANTS } from '../data/merchants';
import { useApp } from '../context/AppContext';
import {
  calculateBestPaymentOption,
  computeProductWaitAndSave,
} from '../engines/pricingEngine';
import { CheckoutDraft, DeliveryPreference, MerchantOfferListing } from '../types';
import { formatINR, formatUnitPrice } from '../utils/format';
import { ProductImage } from '../components/ProductImage';
import { MerchantBadge } from '../components/MerchantBadge';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    state,
    budgetOverview,
    addToBasket,
    setDeliveryPreference,
    startCheckout,
    trackEvent,
  } = useApp();

  const product = PRODUCTS.find((p) => p.id === id);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [basketToast, setBasketToast] = useState(false);

  useEffect(() => {
    if (product) {
      trackEvent('comparison_viewed', { productId: product.id });
    }
  }, [product?.id]);

  if (!product) {
    return (
      <div className="bg-white border border-[#E2E6DF] rounded-2xl p-8 text-center space-y-3">
        <h2 className="font-editorial text-2xl text-[#17231D]">Product not found</h2>
        <button
          onClick={() => navigate('/compare')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#103E32] text-white text-xs font-semibold"
        >
          Back to Compare
        </button>
      </div>
    );
  }

  const variants = product.variants ?? [{ label: product.packSize, multiplier: 1 }];
  const activeVariant = variants[selectedVariantIdx] ?? variants[0];
  const isDefaultPack = activeVariant.multiplier === 1;

  const waitAndSave = computeProductWaitAndSave(
    product,
    state.profile.ownedPaymentMethodIds,
    state.profile.deliveryPreference
  );

  const categorySummary = budgetOverview.categorySummaries.find(
    (c) => c.category.id === product.budgetCategoryId
  );

  const handleBuyListing = (listing: MerchantOfferListing) => {
    const scaledUnit = Math.round(listing.listedPrice * activeVariant.multiplier);
    const scaledUsual = Math.round(product.usualPrice * activeVariant.multiplier);
    const info = MERCHANTS[listing.merchantId];
    const subtotal = scaledUnit * quantity;
    const deliveryFee = subtotal >= info.minOrderForFreeDelivery ? 0 : info.baseDeliveryFee;

    const draft: CheckoutDraft = {
      source: 'product',
      title: `${product.name} (${activeVariant.label})`,
      strategyLabel: `${info.name} • ${listing.etaLabel}`,
      budgetCategoryId: product.budgetCategoryId,
      productCategory: product.category,
      items: [
        {
          productId: product.id,
          name: product.name,
          packSize: activeVariant.label,
          quantity,
          merchantId: listing.merchantId,
          unitPrice: scaledUnit,
          usualUnitPrice: scaledUsual,
          etaLabel: listing.etaLabel,
          image: product.image,
        },
      ],
      merchantSplit: [
        {
          merchantId: listing.merchantId,
          subtotal,
          deliveryFee,
          handlingFee: info.handlingFee,
          etaLabel: listing.etaLabel,
          itemCount: quantity,
        },
      ],
      usualTotal: scaledUsual * quantity,
      itemsTotal: subtotal,
      deliveryTotal: deliveryFee,
      handlingTotal: info.handlingFee,
      deliverySavings: deliveryFee === 0 ? info.baseDeliveryFee : 0,
      bulkSavings: 0,
      idempotencyKey: `prod-${product.id}-${Date.now()}`,
    };
    startCheckout(draft);
    navigate('/checkout');
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <button
          onClick={() => navigate(-1)}
          className="min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center gap-1 px-2 text-xs font-semibold text-[#17231D]"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#E6EFE3] text-[#103E32]">
          Simulated merchant comparison
        </span>
      </header>

      {/* Product Header Card */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-3.5">
          <ProductImage
            src={product.image}
            alt={product.name}
            productId={product.id}
            category={product.category}
            className="w-20 h-20"
          />

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#E6EFE3] text-[#103E32]">
                {product.brand}
              </span>
              <span className="text-[11px] text-[#68746D] capitalize">
                {product.category.replace('_', ' ')}
              </span>
            </div>
            <h1 className="font-editorial text-xl text-[#17231D] leading-snug">
              {product.name}
            </h1>
            <p className="text-xs text-[#68746D] leading-relaxed">{product.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#E2E6DF]">
          <div className="flex flex-wrap items-center gap-1.5">
            {variants.map((v, idx) => (
              <button
                key={v.label}
                type="button"
                onClick={() => setSelectedVariantIdx(idx)}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  idx === selectedVariantIdx
                    ? 'bg-[#103E32] text-white border-[#103E32]'
                    : 'bg-[#F8F6F0] text-[#17231D] border-[#E2E6DF]'
                }`}
              >
                {v.label}
              </button>
            ))}
            <select
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              aria-label="Quantity"
              className="min-h-[36px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-lg px-2 py-1 text-xs font-semibold"
            >
              {[1, 2, 3, 4, 5].map((q) => (
                <option key={q} value={q}>
                  Qty {q}
                </option>
              ))}
            </select>
          </div>

          {product.category !== 'electronics' && (
            <button
              type="button"
              onClick={() => {
                addToBasket({
                  id: `basket-${product.id}`,
                  productId: product.id,
                  name: product.name,
                  brand: product.brand,
                  packSize: activeVariant.label,
                  unitAmount: product.unitAmount * activeVariant.multiplier,
                  unitLabel: product.unitLabel,
                  image: product.image,
                  quantity,
                  usualUnitPrice: Math.round(product.usualPrice * activeVariant.multiplier),
                  isEssential: false,
                  allowSubstitution: true,
                });
                setBasketToast(true);
                setTimeout(() => setBasketToast(false), 2500);
              }}
              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add to Basket
            </button>
          )}
        </div>

        {basketToast && (
          <div className="text-xs font-semibold text-[#103E32] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Added to your Monthly Essentials basket.
          </div>
        )}
      </section>

      {/* Wait & Save Banner */}
      {waitAndSave.quick && waitAndSave.scheduled && waitAndSave.waitSavings > 0 && (
        <section className="rounded-2xl bg-[#E6EFE3] border border-[#91EFBC] p-4 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#103E32]">
            <Clock className="w-4 h-4" />
            Wait & Save
          </div>
          <h2 className="font-editorial text-lg text-[#103E32] leading-snug">
            Save {formatINR(Math.round(waitAndSave.waitSavings * activeVariant.multiplier * quantity))} by waiting until {waitAndSave.scheduled.etaLabel}
          </h2>
          <p className="text-xs text-[#17231D]">
            Quick ({waitAndSave.quick.etaLabel}):{' '}
            <strong>{formatINR(Math.round(waitAndSave.quick.listedPrice * activeVariant.multiplier * quantity))}</strong>{' '}
            vs Scheduled:{' '}
            <strong>{formatINR(Math.round(waitAndSave.scheduled.listedPrice * activeVariant.multiplier * quantity))}</strong>.
          </p>

          <div className="flex gap-1.5 overflow-x-auto pt-0.5">
            {(
              [
                ['under_20_min', 'Under 20m'],
                ['same_day', 'Same day'],
                ['tomorrow', 'Tomorrow'],
                ['lowest_price', 'Lowest price'],
              ] as [DeliveryPreference, string][]
            ).map(([pref, label]) => (
              <button
                key={pref}
                type="button"
                onClick={() => setDeliveryPreference(pref)}
                className={`shrink-0 min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border ${
                  state.profile.deliveryPreference === pref
                    ? 'bg-[#103E32] text-white border-[#103E32]'
                    : 'bg-white text-[#17231D] border-[#E2E6DF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pack Integrity & Budget Context */}
      <div className="bg-white border border-[#E2E6DF] rounded-xl p-3 space-y-1.5 text-xs">
        <div className="flex items-start gap-2 text-[#68746D]">
          <Info className="w-4 h-4 text-[#103E32] shrink-0 mt-0.5" />
          <span>
            Comparing identical <strong className="text-[#17231D]">{activeVariant.label}</strong> packs only.
            {!isDefaultPack && ' Scaled proportionally for variant comparison.'}
          </span>
        </div>
        {categorySummary && (
          <div className="pt-1.5 border-t border-[#E2E6DF] flex items-center justify-between">
            <span className="text-[#68746D]">{categorySummary.category.name} budget remaining:</span>
            <span className="font-bold text-[#103E32] tabular-nums">
              {formatINR(categorySummary.remaining)} / {formatINR(categorySummary.category.allocated)}
            </span>
          </div>
        )}
      </div>

      {/* Vertical Merchant Listings */}
      <section className="space-y-2.5">
        <h2 className="font-editorial text-xl text-[#17231D]">
          All merchant prices ({activeVariant.label} × {quantity})
        </h2>

        <div className="space-y-2.5">
          {[...product.listings]
            .sort((a, b) => {
              if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
              return a.listedPrice - b.listedPrice;
            })
            .map((listing) => {
              const info = MERCHANTS[listing.merchantId];
              const unitPrice = Math.round(listing.listedPrice * activeVariant.multiplier);
              const subtotal = unitPrice * quantity;
              const deliveryFee =
                subtotal >= info.minOrderForFreeDelivery ? 0 : info.baseDeliveryFee;
              const pay = calculateBestPaymentOption({
                merchantSubtotals: { [listing.merchantId]: subtotal },
                deliveryAndHandlingTotal: deliveryFee + info.handlingFee,
                categories: [product.category],
                ownedPaymentIds: state.profile.ownedPaymentMethodIds,
              });

              const isRecommended =
                waitAndSave.recommendedListing?.merchantId === listing.merchantId &&
                listing.inStock;

              return (
                <div
                  key={listing.merchantId}
                  className={`bg-white rounded-2xl p-4 border space-y-3 ${
                    !listing.inStock
                      ? 'border-[#E2E6DF] opacity-60'
                      : isRecommended
                      ? 'border-[#103E32] ring-1 ring-[#103E32]'
                      : 'border-[#E2E6DF]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MerchantBadge merchantId={listing.merchantId} />
                        {isRecommended && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#103E32] text-[#91EFBC]">
                            Best deal
                          </span>
                        )}
                        {!listing.inStock && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FFF2EE] text-[#B93822]">
                            <AlertCircle className="w-3 h-3" /> Out of stock
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#68746D]">
                        {listing.etaLabel} •{' '}
                        {formatUnitPrice(
                          unitPrice,
                          product.unitAmount * activeVariant.multiplier,
                          product.unitLabel
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-[10px] text-[#68746D]">Final payable</div>
                      <div className="text-lg font-bold text-[#103E32]">
                        {formatINR(pay.finalPayable)}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E6DF] grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#68746D] tabular-nums">
                    <div className="flex justify-between">
                      <span>Product price</span>
                      <strong className="text-[#17231D]">{formatINR(subtotal)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery + fee</span>
                      <strong className="text-[#17231D]">
                        {deliveryFee + info.handlingFee === 0
                          ? '₹0 Free'
                          : formatINR(deliveryFee + info.handlingFee)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Instant off</span>
                      <strong className="text-[#103E32]">
                        {pay.instantDiscount > 0 ? `-${formatINR(pay.instantDiscount)}` : '₹0'}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Future cashback</span>
                      <strong className="text-[#17231D]">
                        {pay.expectedCashback > 0 ? `+${formatINR(pay.expectedCashback)}` : '₹0'}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!listing.inStock}
                    onClick={() => handleBuyListing(listing)}
                    className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#103E32] text-white text-xs font-semibold hover:bg-[#082D23] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{listing.inStock ? `Order via ${info.name}` : 'Currently unavailable'}</span>
                    {listing.inStock && <ArrowRight className="w-3.5 h-3.5 text-[#91EFBC]" />}
                  </button>
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
};
