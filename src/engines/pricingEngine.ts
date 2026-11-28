import {
  BasketItem,
  DeliveryPreference,
  MerchantId,
  MerchantOfferListing,
  PaymentMethod,
  PaymentOffer,
  Product,
  ProductCategory,
} from '../types';
import { MERCHANTS, PAYMENT_METHODS, PAYMENT_OFFERS } from '../data/merchants';
import { PRODUCTS } from '../data/catalog';

export interface OfferEvaluation {
  offer: PaymentOffer;
  paymentMethod: PaymentMethod;
  eligible: boolean;
  reason?: string;
  discountAmount: number;
  instantDiscount: number;
  expectedCashback: number;
}

export interface PaymentRecommendation {
  bestMethod: PaymentMethod;
  bestOffer: OfferEvaluation | null;
  allEvaluations: OfferEvaluation[];
  originalPayable: number;
  instantDiscount: number;
  finalPayable: number;
  expectedCashback: number;
  effectiveNetCost: number;
  explanation: string;
}

function isOfferExpired(expiryDate: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return expiryDate < today;
}

export function evaluateOfferForCart(
  offer: PaymentOffer,
  merchantSubtotals: Partial<Record<MerchantId, number>>,
  categories: ProductCategory[],
  ownedPaymentIds: string[]
): OfferEvaluation {
  const paymentMethod =
    PAYMENT_METHODS.find((m) => m.id === offer.paymentMethodId) ?? PAYMENT_METHODS[0];

  if (!ownedPaymentIds.includes(offer.paymentMethodId)) {
    return {
      offer,
      paymentMethod,
      eligible: false,
      reason: 'Payment method not in your active wallet',
      discountAmount: 0,
      instantDiscount: 0,
      expectedCashback: 0,
    };
  }

  if (isOfferExpired(offer.expiryDate)) {
    return {
      offer,
      paymentMethod,
      eligible: false,
      reason: `Expired on ${offer.expiryDate}`,
      discountAmount: 0,
      instantDiscount: 0,
      expectedCashback: 0,
    };
  }

  const categoryEligible =
    offer.eligibleCategories === 'all' ||
    categories.some((c) => offer.eligibleCategories.includes(c));

  if (!categoryEligible) {
    return {
      offer,
      paymentMethod,
      eligible: false,
      reason: 'Not applicable to items in cart',
      discountAmount: 0,
      instantDiscount: 0,
      expectedCashback: 0,
    };
  }

  // Sum eligible merchant subtotals
  const eligibleAmount = (Object.entries(merchantSubtotals) as [MerchantId, number][]).reduce(
    (sum, [merchantId, amount]) => {
      if (!amount) return sum;
      if (offer.eligibleMerchants === 'all' || offer.eligibleMerchants.includes(merchantId)) {
        return sum + amount;
      }
      return sum;
    },
    0
  );

  if (eligibleAmount <= 0) {
    return {
      offer,
      paymentMethod,
      eligible: false,
      reason: 'Merchant not covered by this offer',
      discountAmount: 0,
      instantDiscount: 0,
      expectedCashback: 0,
    };
  }

  if (eligibleAmount < offer.minTransactionValue) {
    return {
      offer,
      paymentMethod,
      eligible: false,
      reason: `Minimum spend ₹${offer.minTransactionValue.toLocaleString('en-IN')} required (eligible cart: ₹${Math.round(eligibleAmount).toLocaleString('en-IN')})`,
      discountAmount: 0,
      instantDiscount: 0,
      expectedCashback: 0,
    };
  }

  const rawDiscount =
    offer.discountType === 'flat'
      ? offer.discountValue
      : Math.round((eligibleAmount * offer.discountValue) / 100);
  const capped = Math.min(rawDiscount, offer.maxDiscountCap);

  return {
    offer,
    paymentMethod,
    eligible: true,
    discountAmount: capped,
    instantDiscount: offer.benefitTiming === 'instant' ? capped : 0,
    expectedCashback: offer.benefitTiming === 'cashback' ? capped : 0,
  };
}

export function calculateBestPaymentOption(params: {
  merchantSubtotals: Partial<Record<MerchantId, number>>;
  deliveryAndHandlingTotal: number;
  categories: ProductCategory[];
  ownedPaymentIds: string[];
  selectedPaymentMethodId?: string;
}): PaymentRecommendation {
  const itemsTotal = Object.values(params.merchantSubtotals).reduce(
    (sum, v) => sum + (v ?? 0),
    0
  );
  const originalPayable = itemsTotal + params.deliveryAndHandlingTotal;

  const evaluations = PAYMENT_OFFERS.map((offer) =>
    evaluateOfferForCart(
      offer,
      params.merchantSubtotals,
      params.categories,
      params.ownedPaymentIds
    )
  );

  // Pick best eligible offer per payment method (respecting non-stackability)
  const bestByMethod = new Map<string, OfferEvaluation>();
  for (const ev of evaluations) {
    if (!ev.eligible) continue;
    const prev = bestByMethod.get(ev.paymentMethod.id);
    if (!prev) {
      bestByMethod.set(ev.paymentMethod.id, ev);
    } else {
      // Strongly prefer immediate instant discounts over deferred statement cashback
      const prevScore = prev.instantDiscount * 2 + prev.expectedCashback * 0.5;
      const currScore = ev.instantDiscount * 2 + ev.expectedCashback * 0.5;
      if (currScore > prevScore) {
        bestByMethod.set(ev.paymentMethod.id, ev);
      }
    }
  }

  const rankedEligible = Array.from(bestByMethod.values()).sort((a, b) => {
    const scoreA = a.instantDiscount * 2 + a.expectedCashback * 0.5;
    const scoreB = b.instantDiscount * 2 + b.expectedCashback * 0.5;
    return scoreB - scoreA;
  });

  const bestAuto = rankedEligible[0] ?? null;

  let activeEval: OfferEvaluation | null = bestAuto;
  let activeMethod =
    bestAuto?.paymentMethod ??
    PAYMENT_METHODS.find((m) => params.ownedPaymentIds.includes(m.id)) ??
    PAYMENT_METHODS[0];

  if (params.selectedPaymentMethodId) {
    const chosenMethod = PAYMENT_METHODS.find((m) => m.id === params.selectedPaymentMethodId);
    if (chosenMethod) {
      activeMethod = chosenMethod;
      activeEval = bestByMethod.get(chosenMethod.id) ?? null;
    }
  }

  const instantDiscount = activeEval?.instantDiscount ?? 0;
  const expectedCashback = activeEval?.expectedCashback ?? 0;
  const finalPayable = Math.max(0, originalPayable - instantDiscount);
  const effectiveNetCost = Math.max(0, finalPayable - expectedCashback);

  let explanation = 'No additional card offer applies to this basket; paying via standard method.';
  if (activeEval) {
    if (activeEval.instantDiscount > 0) {
      explanation = `${activeEval.paymentMethod.shortName} gives an instant ₹${activeEval.instantDiscount} reduction at checkout, lowering your cash outflow immediately without waiting for statement cashback.`;
    } else if (activeEval.expectedCashback > 0) {
      explanation = `${activeEval.paymentMethod.shortName} earns ₹${activeEval.expectedCashback} in deferred statement cashback. Checkout payable remains ₹${finalPayable.toLocaleString('en-IN')}.`;
    }
  }

  return {
    bestMethod: activeMethod,
    bestOffer: activeEval,
    allEvaluations: evaluations,
    originalPayable,
    instantDiscount,
    finalPayable,
    expectedCashback,
    effectiveNetCost,
    explanation,
  };
}

export type StrategyId =
  | 'cheapest_single'
  | 'cheapest_split'
  | 'fastest_delivery'
  | 'best_balance';

export interface StrategyLineItem {
  basketItemId: string;
  productId: string;
  name: string;
  packSize: string;
  quantity: number;
  merchantId: MerchantId;
  unitPrice: number;
  usualUnitPrice: number;
  etaMinutes: number;
  etaLabel: string;
  image: string;
  inStock: boolean;
}

export interface StrategyMerchantLeg {
  merchantId: MerchantId;
  subtotal: number;
  deliveryFee: number;
  handlingFee: number;
  etaLabel: string;
  etaMinutes: number;
  itemCount: number;
  freeDeliveryThreshold: number;
}

export interface BasketStrategyResult {
  id: StrategyId;
  title: string;
  subtitle: string;
  recommended: boolean;
  available: boolean;
  unavailableReason?: string;
  lines: StrategyLineItem[];
  merchantLegs: StrategyMerchantLeg[];
  usualTotal: number;
  itemsTotal: number;
  deliveryTotal: number;
  handlingTotal: number;
  basketSubtotalWithFees: number;
  instantDiscount: number;
  expectedCashback: number;
  finalPayable: number;
  effectiveNetCost: number;
  totalSavingsVsUsual: number;
  deliverySavings: number;
  bestPaymentMethodName: string;
  maxEtaLabel: string;
  maxEtaMinutes: number;
  explanation: string;
}

function getListingForProduct(
  product: Product,
  merchantId: MerchantId
): MerchantOfferListing | undefined {
  return product.listings.find((l) => l.merchantId === merchantId && l.inStock);
}

function buildStrategyMetrics(
  id: StrategyId,
  title: string,
  subtitle: string,
  lines: StrategyLineItem[],
  ownedPaymentIds: string[],
  usualTotal: number
): BasketStrategyResult {
  const byMerchant = new Map<MerchantId, StrategyLineItem[]>();
  for (const line of lines) {
    const arr = byMerchant.get(line.merchantId) ?? [];
    arr.push(line);
    byMerchant.set(line.merchantId, arr);
  }

  const merchantLegs: StrategyMerchantLeg[] = [];
  const merchantSubtotals: Partial<Record<MerchantId, number>> = {};
  let itemsTotal = 0;
  let deliveryTotal = 0;
  let handlingTotal = 0;
  let deliverySavings = 0;
  let maxEtaMinutes = 0;
  let maxEtaLabel = '';

  for (const [mId, mLines] of byMerchant.entries()) {
    const info = MERCHANTS[mId];
    const subtotal = mLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
    const qualifiesFree = subtotal >= info.minOrderForFreeDelivery;
    const deliveryFee = qualifiesFree ? 0 : info.baseDeliveryFee;
    const handlingFee = info.handlingFee;

    if (qualifiesFree) {
      deliverySavings += info.baseDeliveryFee;
    }

    const legEta = Math.max(...mLines.map((l) => l.etaMinutes));
    const legEtaLabel =
      mLines.find((l) => l.etaMinutes === legEta)?.etaLabel ?? info.typicalEtaLabel;

    if (legEta >= maxEtaMinutes) {
      maxEtaMinutes = legEta;
      maxEtaLabel = legEtaLabel;
    }

    merchantLegs.push({
      merchantId: mId,
      subtotal,
      deliveryFee,
      handlingFee,
      etaLabel: legEtaLabel,
      etaMinutes: legEta,
      itemCount: mLines.reduce((s, l) => s + l.quantity, 0),
      freeDeliveryThreshold: info.minOrderForFreeDelivery,
    });

    merchantSubtotals[mId] = subtotal;
    itemsTotal += subtotal;
    deliveryTotal += deliveryFee;
    handlingTotal += handlingFee;
  }

  const categories: ProductCategory[] = Array.from(
    new Set(
      lines
        .map((l) => PRODUCTS.find((p) => p.id === l.productId)?.category)
        .filter((c): c is ProductCategory => Boolean(c))
    )
  );

  const paymentRec = calculateBestPaymentOption({
    merchantSubtotals,
    deliveryAndHandlingTotal: deliveryTotal + handlingTotal,
    categories: categories.length ? categories : ['groceries'],
    ownedPaymentIds,
  });

  const basketSubtotalWithFees = itemsTotal + deliveryTotal + handlingTotal;
  const finalPayable = paymentRec.finalPayable;
  const totalSavingsVsUsual = Math.max(0, usualTotal - finalPayable);

  return {
    id,
    title,
    subtitle,
    recommended: false,
    available: lines.length > 0,
    lines,
    merchantLegs,
    usualTotal,
    itemsTotal,
    deliveryTotal,
    handlingTotal,
    basketSubtotalWithFees,
    instantDiscount: paymentRec.instantDiscount,
    expectedCashback: paymentRec.expectedCashback,
    finalPayable,
    effectiveNetCost: paymentRec.effectiveNetCost,
    totalSavingsVsUsual,
    deliverySavings,
    bestPaymentMethodName: paymentRec.bestMethod.shortName,
    maxEtaLabel: maxEtaLabel || 'Tomorrow 7–9 AM',
    maxEtaMinutes,
    explanation: '',
  };
}

export function optimiseEssentialsBasket(
  basket: BasketItem[],
  ownedPaymentIds: string[],
  deliveryPreference: DeliveryPreference
): {
  strategies: BasketStrategyResult[];
  recommended: BasketStrategyResult | null;
} {
  if (basket.length === 0) {
    return { strategies: [], recommended: null };
  }

  const usualTotal = basket.reduce((s, i) => s + i.usualUnitPrice * i.quantity, 0);

  const resolveProduct = (item: BasketItem): Product | undefined =>
    PRODUCTS.find((p) => p.id === item.productId);

  const buildSinglePlatform = (
    merchantPool: MerchantId[]
  ): BasketStrategyResult | null => {
    let bestResult: BasketStrategyResult | null = null;
    for (const mId of merchantPool) {
      const lines: StrategyLineItem[] = [];
      let allCovered = true;
      for (const item of basket) {
        const product = resolveProduct(item);
        if (!product) {
          allCovered = false;
          break;
        }
        const listing = getListingForProduct(product, mId);
        if (!listing) {
          allCovered = false;
          break;
        }
        lines.push({
          basketItemId: item.id,
          productId: item.productId,
          name: item.name,
          packSize: item.packSize,
          quantity: item.quantity,
          merchantId: mId,
          unitPrice: listing.listedPrice,
          usualUnitPrice: item.usualUnitPrice,
          etaMinutes: listing.etaMinutes,
          etaLabel: listing.etaLabel,
          image: item.image,
          inStock: true,
        });
      }
      if (!allCovered) continue;
      const candidate = buildStrategyMetrics(
        'cheapest_single',
        'Cheapest single-platform basket',
        `All ${basket.length} items via ${MERCHANTS[mId].name}`,
        lines,
        ownedPaymentIds,
        usualTotal
      );
      if (!bestResult || candidate.finalPayable < bestResult.finalPayable) {
        bestResult = candidate;
      }
    }
    return bestResult;
  };

  // 1. Cheapest Single-Platform
  const singlePool: MerchantId[] = [
    'bigbasket',
    'amazon',
    'flipkart',
    'blinkit',
    'zepto',
    'instamart',
  ];
  const cheapestSingle = buildSinglePlatform(singlePool);

  // 2. Cheapest Split-Platform (pick lowest item price across all in-stock merchants)
  const splitLines: StrategyLineItem[] = [];
  for (const item of basket) {
    const product = resolveProduct(item);
    if (!product) continue;
    const inStockListings = product.listings
      .filter((l) => l.inStock)
      .sort((a, b) => a.listedPrice - b.listedPrice);
    const chosen = inStockListings[0];
    if (!chosen) continue;
    splitLines.push({
      basketItemId: item.id,
      productId: item.productId,
      name: item.name,
      packSize: item.packSize,
      quantity: item.quantity,
      merchantId: chosen.merchantId,
      unitPrice: chosen.listedPrice,
      usualUnitPrice: item.usualUnitPrice,
      etaMinutes: chosen.etaMinutes,
      etaLabel: chosen.etaLabel,
      image: item.image,
      inStock: true,
    });
  }
  const cheapestSplit = buildStrategyMetrics(
    'cheapest_split',
    'Cheapest split-platform basket',
    'Lowest per-item price across platforms',
    splitLines,
    ownedPaymentIds,
    usualTotal
  );
  if (cheapestSingle && cheapestSplit.finalPayable >= cheapestSingle.finalPayable) {
    const extraFees = cheapestSplit.deliveryTotal + cheapestSplit.handlingTotal;
    cheapestSplit.explanation = `Although splitting lowers raw item prices to ₹${cheapestSplit.itemsTotal.toLocaleString('en-IN')}, extra small-order delivery fees (₹${extraFees}) make split checkout cost ₹${(cheapestSplit.finalPayable - cheapestSingle.finalPayable).toLocaleString('en-IN')} more than single-platform checkout.`;
  } else {
    cheapestSplit.explanation =
      'Splitting across merchants beats single-platform pricing even after accounting for delivery thresholds.';
  }

  // 3. Fastest Delivery Basket (under 20 mins quick-commerce)
  const fastLines: StrategyLineItem[] = [];
  for (const item of basket) {
    const product = resolveProduct(item);
    if (!product) continue;
    const quick = product.listings
      .filter((l) => l.inStock && l.etaMinutes <= 20)
      .sort((a, b) => a.etaMinutes - b.etaMinutes || a.listedPrice - b.listedPrice);
    const fallback = product.listings
      .filter((l) => l.inStock)
      .sort((a, b) => a.etaMinutes - b.etaMinutes)[0];
    const chosen = quick[0] ?? fallback;
    if (!chosen) continue;
    fastLines.push({
      basketItemId: item.id,
      productId: item.productId,
      name: item.name,
      packSize: item.packSize,
      quantity: item.quantity,
      merchantId: chosen.merchantId,
      unitPrice: chosen.listedPrice,
      usualUnitPrice: item.usualUnitPrice,
      etaMinutes: chosen.etaMinutes,
      etaLabel: chosen.etaLabel,
      image: item.image,
      inStock: true,
    });
  }
  // Prefer single quick-commerce cart if one covers all items cleanly
  const singleQuick = buildSinglePlatform(['zepto', 'blinkit', 'instamart']);
  const fastestBase =
    singleQuick && singleQuick.maxEtaMinutes <= 20
      ? {
          ...singleQuick,
          id: 'fastest_delivery' as StrategyId,
          title: 'Fastest delivery basket',
          subtitle: `Instant ${singleQuick.maxEtaLabel} via ${MERCHANTS[singleQuick.merchantLegs[0].merchantId].name}`,
        }
      : buildStrategyMetrics(
          'fastest_delivery',
          'Fastest delivery basket',
          'Quickest available in-stock delivery',
          fastLines,
          ownedPaymentIds,
          usualTotal
        );

  if (cheapestSingle) {
    const conveniencePremium = Math.max(0, fastestBase.finalPayable - cheapestSingle.finalPayable);
    fastestBase.explanation =
      conveniencePremium > 0
        ? `Arrives in ${fastestBase.maxEtaLabel}, but costs ₹${conveniencePremium.toLocaleString('en-IN')} more than waiting for ${cheapestSingle.maxEtaLabel}.`
        : `Fastest available delivery in ${fastestBase.maxEtaLabel}.`;
  }

  // 4. Best Balance of Price & Convenience (respecting DeliveryPreference)
  const maxAllowedMinutes =
    deliveryPreference === 'under_20_min'
      ? 20
      : deliveryPreference === 'same_day'
      ? 360
      : Infinity;

  const eligiblePool = singlePool.filter(
    (mId) => MERCHANTS[mId].typicalEtaMinutes <= maxAllowedMinutes
  );
  const balancedCandidate =
    buildSinglePlatform(eligiblePool.length > 0 ? eligiblePool : singlePool) ??
    cheapestSingle ??
    fastestBase;

  const bestBalance: BasketStrategyResult = {
    ...balancedCandidate,
    id: 'best_balance',
    title: 'Best balance of price & convenience',
    subtitle: `${MERCHANTS[balancedCandidate.merchantLegs[0]?.merchantId ?? 'bigbasket'].name} • Single delivery • ${balancedCandidate.maxEtaLabel}`,
  };

  if (cheapestSingle) {
    cheapestSingle.explanation = `One unified delivery from ${MERCHANTS[cheapestSingle.merchantLegs[0].merchantId].name} waives delivery fees above ₹${MERCHANTS[cheapestSingle.merchantLegs[0].merchantId].minOrderForFreeDelivery.toLocaleString('en-IN')} and qualifies for ₹${cheapestSingle.instantDiscount} instant ${cheapestSingle.bestPaymentMethodName} savings.`;
  }

  bestBalance.explanation =
    deliveryPreference === 'under_20_min'
      ? `Respects your 20-minute delivery deadline with a single quick-commerce drop and zero split-cart overhead.`
      : `Single-checkout ${MERCHANTS[bestBalance.merchantLegs[0]?.merchantId ?? 'bigbasket'].name} cart avoids split delivery charges, qualifies for ₹${bestBalance.instantDiscount} instant card discount, and saves ₹${bestBalance.totalSavingsVsUsual.toLocaleString('en-IN')} vs usual monthly spend.`;

  const strategies: BasketStrategyResult[] = [
    bestBalance,
    ...(cheapestSingle ? [cheapestSingle] : []),
    cheapestSplit,
    fastestBase,
  ];

  // Mark recommended based on lowest payable within delivery preference
  const winner =
    deliveryPreference === 'under_20_min'
      ? fastestBase
      : cheapestSingle && cheapestSingle.finalPayable <= cheapestSplit.finalPayable
      ? bestBalance
      : cheapestSplit.finalPayable < bestBalance.finalPayable
      ? cheapestSplit
      : bestBalance;

  for (const s of strategies) {
    s.recommended = s.id === winner.id;
  }

  return { strategies, recommended: winner };
}

export function computeProductWaitAndSave(
  product: Product,
  ownedPaymentIds: string[],
  deliveryPreference: DeliveryPreference
) {
  const inStock = product.listings.filter((l) => l.inStock);
  const quickOptions = inStock
    .filter((l) => l.etaMinutes <= 20)
    .sort((a, b) => a.listedPrice - b.listedPrice);
  const scheduledOptions = inStock
    .filter((l) => l.etaMinutes > 20)
    .sort((a, b) => a.listedPrice - b.listedPrice);

  const quick = quickOptions[0] ?? null;
  const scheduled = scheduledOptions[0] ?? null;

  const maxMinutes =
    deliveryPreference === 'under_20_min'
      ? 20
      : deliveryPreference === 'same_day'
      ? 360
      : Infinity;

  const deadlineCandidates = inStock
    .filter((l) => l.etaMinutes <= maxMinutes)
    .sort((a, b) => {
      const infoA = MERCHANTS[a.merchantId];
      const infoB = MERCHANTS[b.merchantId];
      const delA = a.listedPrice >= infoA.minOrderForFreeDelivery ? 0 : infoA.baseDeliveryFee;
      const delB = b.listedPrice >= infoB.minOrderForFreeDelivery ? 0 : infoB.baseDeliveryFee;
      return a.listedPrice + delA + infoA.handlingFee - (b.listedPrice + delB + infoB.handlingFee);
    });

  const recommendedListing = deadlineCandidates[0] ?? inStock[0] ?? null;
  const waitSavings =
    quick && scheduled ? Math.max(0, quick.listedPrice - scheduled.listedPrice) : 0;

  const evalForRecommended = recommendedListing
    ? calculateBestPaymentOption({
        merchantSubtotals: { [recommendedListing.merchantId]: recommendedListing.listedPrice },
        deliveryAndHandlingTotal:
          (recommendedListing.listedPrice >=
          MERCHANTS[recommendedListing.merchantId].minOrderForFreeDelivery
            ? 0
            : MERCHANTS[recommendedListing.merchantId].baseDeliveryFee) +
          MERCHANTS[recommendedListing.merchantId].handlingFee,
        categories: [product.category],
        ownedPaymentIds,
      })
    : null;

  return {
    quick,
    scheduled,
    waitSavings,
    recommendedListing,
    evalForRecommended,
  };
}
