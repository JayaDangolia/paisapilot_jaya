import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AnalyticsEvent,
  BasketItem,
  BudgetCategory,
  BudgetCategoryId,
  CheckoutDraft,
  DeliveryPreference,
  NotificationItem,
  RecurringFrequency,
  SavedBasketSnapshot,
  SavingsGoal,
  ScanPaymentDraft,
  TransactionRecord,
  UserProfile,
} from '../types';
import {
  DEFAULT_ANALYTICS,
  DEFAULT_BUDGET_CATEGORIES,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_SAVED_BASKETS,
  DEFAULT_SAVINGS_GOALS,
  DEFAULT_TRANSACTIONS,
  DEFAULT_USER_PROFILE,
  INITIAL_ESSENTIALS_BASKET,
} from '../data/demoState';
import {
  BudgetOverview,
  computeBudgetOverview,
  isSameBillingMonth,
} from '../engines/budgetEngine';
import {
  BasketStrategyResult,
  optimiseEssentialsBasket,
} from '../engines/pricingEngine';

const STORAGE_KEY = 'paisapilot_app_state_v3';

export interface MonthlySavingsPoint {
  month: string;
  priceSavings: number;
  cardDiscounts: number;
  deliverySaved: number;
}

export interface PersistedState {
  profile: UserProfile;
  budgets: BudgetCategory[];
  basket: BasketItem[];
  basketFrequency: RecurringFrequency;
  savedBaskets: SavedBasketSnapshot[];
  transactions: TransactionRecord[];
  goals: SavingsGoal[];
  notifications: NotificationItem[];
  analytics: AnalyticsEvent[];
  checkoutDraft: CheckoutDraft | null;
  scanDraft: ScanPaymentDraft | null;
  confirmedIdempotencyKeys: string[];
  allocatedOrderIds: string[];
  lastOrderId: string | null;
  cycleDaysOverride: number | null;
  showOnboarding: boolean;
  recentSearches: string[];
}

function getDefaultPersistedState(): PersistedState {
  return {
    profile: DEFAULT_USER_PROFILE,
    budgets: DEFAULT_BUDGET_CATEGORIES,
    basket: INITIAL_ESSENTIALS_BASKET,
    basketFrequency: 'monthly',
    savedBaskets: DEFAULT_SAVED_BASKETS,
    transactions: DEFAULT_TRANSACTIONS,
    goals: DEFAULT_SAVINGS_GOALS,
    notifications: DEFAULT_NOTIFICATIONS,
    analytics: DEFAULT_ANALYTICS,
    checkoutDraft: null,
    scanDraft: null,
    confirmedIdempotencyKeys: [],
    allocatedOrderIds: [],
    lastOrderId: null,
    cycleDaysOverride: null,
    showOnboarding: false,
    recentSearches: ['Atta', 'Cooking oil', 'Detergent'],
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const fallback = getDefaultPersistedState();
    return {
      ...fallback,
      ...parsed,
      profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
      budgets:
        Array.isArray(parsed.budgets) && parsed.budgets.length
          ? parsed.budgets
          : fallback.budgets,
      basket: Array.isArray(parsed.basket) ? parsed.basket : fallback.basket,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : fallback.transactions,
      goals: Array.isArray(parsed.goals) ? parsed.goals : fallback.goals,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : fallback.notifications,
      analytics: Array.isArray(parsed.analytics) ? parsed.analytics : fallback.analytics,
      confirmedIdempotencyKeys: Array.isArray(parsed.confirmedIdempotencyKeys)
        ? parsed.confirmedIdempotencyKeys
        : [],
      allocatedOrderIds: Array.isArray(parsed.allocatedOrderIds)
        ? parsed.allocatedOrderIds
        : [],
      recentSearches: Array.isArray(parsed.recentSearches)
        ? parsed.recentSearches
        : fallback.recentSearches,
    };
  } catch {
    return getDefaultPersistedState();
  }
}

export type DesktopDisplayMode = 'showcase' | 'mobile_full' | 'desktop_full';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppContextValue {
  state: PersistedState;
  windowWidth: number;
  isActualMobileDevice: boolean;
  isMobileViewport: boolean;
  desktopDisplayMode: DesktopDisplayMode;
  setDesktopDisplayMode: (mode: DesktopDisplayMode) => void;
  isDesktopFullView: boolean;
  canInstallPrompt: boolean;
  triggerPwaInstall: () => Promise<'prompted' | 'unavailable'>;
  guidedDemoOpen: boolean;
  setGuidedDemoOpen: (open: boolean) => void;

  budgetOverview: BudgetOverview;
  basketOptimisation: {
    strategies: BasketStrategyResult[];
    recommended: BasketStrategyResult | null;
  };
  realisedSavingsThisMonth: number;
  totalLifetimeRealisedSavings: number;
  monthlySavingsHistory: MonthlySavingsPoint[];
  unreadNotificationCount: number;

  // Search
  recordSearch: (term: string) => void;

  // Profile & Onboarding
  setShowOnboarding: (show: boolean) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  completeOnboarding: (profile: UserProfile, budgets: BudgetCategory[]) => void;
  setDeliveryPreference: (pref: DeliveryPreference) => void;
  setCycleDaysOverride: (days: number | null) => void;
  resetDemoData: () => void;

  // Budgets & Manual Expense
  updateBudgetCategory: (id: BudgetCategoryId, allocated: number) => void;
  addCustomBudgetCategory: (name: string, allocated: number, alertThresholdPct?: number) => void;
  deleteCustomBudgetCategory: (id: BudgetCategoryId) => void;
  reallocateBudget: (
    fromId: BudgetCategoryId,
    toId: BudgetCategoryId,
    amount: number
  ) => { ok: boolean; error?: string };
  updateCategoryAlertThreshold: (id: BudgetCategoryId, pct: number) => void;
  addManualExpense: (params: {
    title: string;
    merchantName: string;
    categoryId: BudgetCategoryId;
    amountPaid: number;
    paymentMethodId: string;
    paymentMethodName: string;
  }) => void;

  // Basket
  addToBasket: (item: BasketItem) => void;
  removeFromBasket: (basketItemId: string) => void;
  updateBasketItem: (basketItemId: string, patch: Partial<BasketItem>) => void;
  setBasketFrequency: (freq: RecurringFrequency) => void;
  saveCurrentBasketSnapshot: (name?: string) => void;
  loadBasketSnapshot: (snapshotId: string) => void;

  // Checkout & Orders
  startCheckout: (draft: CheckoutDraft) => void;
  confirmDemoOrder: (params: {
    paymentMethodId: string;
    paymentMethodName: string;
    instantDiscount: number;
    expectedCashback: number;
    finalPayable: number;
  }) => { orderId: string; alreadyProcessed: boolean };
  startScanPayment: (draft: ScanPaymentDraft) => void;
  confirmDemoScanPayment: (params: {
    amount: number;
    categoryId: BudgetCategoryId;
    note?: string;
  }) => { txId: string; orderId: string; alreadyProcessed: boolean };
  cancelDemoOrder: (transactionId: string) => void;
  markCashbackReceived: (transactionId: string) => void;

  // Wealth & Savings Allocation (No Double Counting)
  createSavingsGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => void;
  allocateBudgetSavingsToGoal: (params: {
    fromCategoryId: BudgetCategoryId;
    goalId: string;
    amount: number;
    orderId?: string;
  }) => { ok: boolean; error?: string };

  // Notifications & Analytics
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  trackEvent: (
    name: AnalyticsEvent['name'],
    meta?: Record<string, string | number | boolean>
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [windowWidth, setWindowWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 430
  );
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [guidedDemoOpen, setGuidedDemoOpen] = useState(false);
  const [desktopDisplayMode, setDesktopDisplayMode] = useState<DesktopDisplayMode>('showcase');

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const isActualMobileDevice = windowWidth < 1024;
  const isDesktopFullView = !isActualMobileDevice && desktopDisplayMode === 'desktop_full';
  const isMobileViewport = !isDesktopFullView;

  const triggerPwaInstall = async (): Promise<'prompted' | 'unavailable'> => {
    if (!deferredInstallPrompt) return 'unavailable';
    await deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    setDeferredInstallPrompt(null);
    return 'prompted';
  };

  const basketOptimisation = useMemo(
    () =>
      optimiseEssentialsBasket(
        state.basket,
        state.profile.ownedPaymentMethodIds,
        state.profile.deliveryPreference
      ),
    [state.basket, state.profile.ownedPaymentMethodIds, state.profile.deliveryPreference]
  );

  const budgetOverview = useMemo(
    () =>
      computeBudgetOverview({
        monthlyIncome: state.profile.monthlyIncome,
        salaryDate: state.profile.salaryDate,
        categories: state.budgets,
        transactions: state.transactions,
        cycleDaysOverride: state.cycleDaysOverride,
        upcomingEssentialsEstimate: basketOptimisation.recommended?.finalPayable ?? 0,
      }),
    [
      state.profile.monthlyIncome,
      state.profile.salaryDate,
      state.budgets,
      state.transactions,
      state.cycleDaysOverride,
      basketOptimisation.recommended?.finalPayable,
    ]
  );

  const txSavings = (t: TransactionRecord) =>
    t.priceComparisonSavings +
    t.bulkSavings +
    t.instantDiscount +
    t.deliverySavings +
    (t.cashbackReceived ? t.expectedCashback : 0);

  const realisedSavingsThisMonth = useMemo(() => {
    const now = new Date();
    return state.transactions
      .filter((t) => t.status === 'confirmed' && isSameBillingMonth(t.date, now))
      .reduce((sum, t) => sum + txSavings(t), 0);
  }, [state.transactions]);

  const totalLifetimeRealisedSavings = useMemo(() => {
    return state.transactions
      .filter((t) => t.status === 'confirmed')
      .reduce((sum, t) => sum + txSavings(t), 0);
  }, [state.transactions]);

  const monthlySavingsHistory = useMemo<MonthlySavingsPoint[]>(() => {
    const map = new Map<
      string,
      { label: string; sortKey: string; priceSavings: number; cardDiscounts: number; deliverySaved: number }
    >();
    const confirmed = state.transactions.filter((t) => t.status === 'confirmed');
    for (const tx of confirmed) {
      const d = new Date(tx.date);
      if (Number.isNaN(d.getTime())) continue;
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const entry = map.get(sortKey) ?? {
        label,
        sortKey,
        priceSavings: 0,
        cardDiscounts: 0,
        deliverySaved: 0,
      };
      entry.priceSavings += tx.priceComparisonSavings + tx.bulkSavings;
      entry.cardDiscounts += tx.instantDiscount + (tx.cashbackReceived ? tx.expectedCashback : 0);
      entry.deliverySaved += tx.deliverySavings;
      map.set(sortKey, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map((e) => ({
        month: e.label,
        priceSavings: e.priceSavings,
        cardDiscounts: e.cardDiscounts,
        deliverySaved: e.deliverySaved,
      }));
  }, [state.transactions]);

  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const trackEvent = (
    name: AnalyticsEvent['name'],
    meta?: Record<string, string | number | boolean>
  ) => {
    const evt: AnalyticsEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      timestamp: new Date().toISOString(),
      meta,
    };
    setState((prev) => ({
      ...prev,
      analytics: [evt, ...prev.analytics].slice(0, 200),
    }));
  };

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      recentSearches: [
        clean,
        ...prev.recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 5),
    }));
  };

  const setShowOnboarding = (show: boolean) =>
    setState((prev) => ({ ...prev, showOnboarding: show }));

  const updateProfile = (patch: Partial<UserProfile>) =>
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));

  const completeOnboarding = (profile: UserProfile, budgets: BudgetCategory[]) => {
    setState((prev) => ({
      ...prev,
      profile: { ...profile, onboardingCompleted: true },
      budgets,
      showOnboarding: false,
      analytics: [
        {
          id: `evt-${Date.now()}`,
          name: 'onboarding_completed',
          timestamp: new Date().toISOString(),
          meta: { income: profile.monthlyIncome },
        },
        ...prev.analytics,
      ],
    }));
  };

  const setDeliveryPreference = (pref: DeliveryPreference) =>
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, deliveryPreference: pref },
    }));

  const setCycleDaysOverride = (days: number | null) =>
    setState((prev) => ({ ...prev, cycleDaysOverride: days }));

  const resetDemoData = () => {
    const fresh = getDefaultPersistedState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  const updateBudgetCategory = (id: BudgetCategoryId, allocated: number) => {
    const safe = Math.max(0, Math.round(allocated));
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) => (b.id === id ? { ...b, allocated: safe } : b)),
    }));
  };

  const addCustomBudgetCategory = (
    name: string,
    allocated: number,
    alertThresholdPct = 80
  ) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = `custom_${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`;
    setState((prev) => ({
      ...prev,
      budgets: [
        ...prev.budgets,
        {
          id,
          name: trimmed,
          allocated: Math.max(0, Math.round(allocated)),
          type: 'discretionary',
          iconKey: 'wallet',
          alertThresholdPct,
          isCustom: true,
        },
      ],
    }));
  };

  const deleteCustomBudgetCategory = (id: BudgetCategoryId) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => !(b.id === id && b.isCustom)),
    }));
  };

  const reallocateBudget = (
    fromId: BudgetCategoryId,
    toId: BudgetCategoryId,
    amount: number
  ): { ok: boolean; error?: string } => {
    const cleanAmount = Math.round(amount);
    if (cleanAmount <= 0) return { ok: false, error: 'Enter a positive amount.' };
    if (fromId === toId) return { ok: false, error: 'Choose two different categories.' };

    const fromSummary = budgetOverview.categorySummaries.find((c) => c.category.id === fromId);
    if (!fromSummary || fromSummary.remaining < cleanAmount) {
      return {
        ok: false,
        error: `Only ₹${Math.max(0, fromSummary?.remaining ?? 0).toLocaleString('en-IN')} available in ${fromSummary?.category.name ?? 'source category'}.`,
      };
    }

    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) => {
        if (b.id === fromId) return { ...b, allocated: Math.max(0, b.allocated - cleanAmount) };
        if (b.id === toId) return { ...b, allocated: b.allocated + cleanAmount };
        return b;
      }),
    }));
    return { ok: true };
  };

  const updateCategoryAlertThreshold = (id: BudgetCategoryId, pct: number) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) =>
        b.id === id ? { ...b, alertThresholdPct: Math.max(50, Math.min(100, pct)) } : b
      ),
    }));
  };

  const addManualExpense: AppContextValue['addManualExpense'] = (params) => {
    const tx: TransactionRecord = {
      id: `tx-man-${Date.now()}`,
      title: params.title.trim() || 'Manual expense',
      merchantName: params.merchantName.trim() || 'Offline / Merchant',
      categoryId: params.categoryId,
      date: new Date().toISOString(),
      amountPaid: Math.max(1, Math.round(params.amountPaid)),
      usualBaseline: Math.max(1, Math.round(params.amountPaid)),
      priceComparisonSavings: 0,
      bulkSavings: 0,
      instantDiscount: 0,
      deliverySavings: 0,
      expectedCashback: 0,
      cashbackReceived: false,
      paymentMethodId: params.paymentMethodId,
      paymentMethodName: params.paymentMethodName,
      status: 'confirmed',
      itemsSummary: 'Logged manually in Budget Manager',
    };
    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
    }));
  };

  const addToBasket = (item: BasketItem) => {
    setState((prev) => {
      const existing = prev.basket.find((b) => b.productId === item.productId);
      if (existing) {
        return {
          ...prev,
          basket: prev.basket.map((b) =>
            b.productId === item.productId
              ? { ...b, quantity: b.quantity + item.quantity }
              : b
          ),
        };
      }
      return { ...prev, basket: [...prev.basket, item] };
    });
  };

  const removeFromBasket = (basketItemId: string) => {
    setState((prev) => ({
      ...prev,
      basket: prev.basket.filter((b) => b.id !== basketItemId),
    }));
  };

  const updateBasketItem = (basketItemId: string, patch: Partial<BasketItem>) => {
    setState((prev) => ({
      ...prev,
      basket: prev.basket.map((b) => (b.id === basketItemId ? { ...b, ...patch } : b)),
    }));
  };

  const setBasketFrequency = (freq: RecurringFrequency) =>
    setState((prev) => ({ ...prev, basketFrequency: freq }));

  const saveCurrentBasketSnapshot = (name?: string) => {
    const totalUsual = state.basket.reduce((s, i) => s + i.usualUnitPrice * i.quantity, 0);
    const totalOptimised =
      basketOptimisation.recommended?.itemsTotal ??
      state.basket.reduce((s, i) => s + i.usualUnitPrice * i.quantity, 0);

    const snapshot: SavedBasketSnapshot = {
      id: `snap-${Date.now()}`,
      name:
        name?.trim() ||
        `Saved Basket (${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`,
      savedAt: new Date().toISOString(),
      frequency: state.basketFrequency,
      items: state.basket,
      totalUsual,
      totalOptimised,
    };
    setState((prev) => ({
      ...prev,
      savedBaskets: [snapshot, ...prev.savedBaskets].slice(0, 8),
    }));
  };

  const loadBasketSnapshot = (snapshotId: string) => {
    const found = state.savedBaskets.find((s) => s.id === snapshotId);
    if (!found) return;
    setState((prev) => ({
      ...prev,
      basket: found.items,
      basketFrequency: found.frequency,
    }));
  };

  const startCheckout = (draft: CheckoutDraft) => {
    setState((prev) => ({
      ...prev,
      checkoutDraft: draft,
      analytics: [
        {
          id: `evt-${Date.now()}`,
          name: 'checkout_started',
          timestamp: new Date().toISOString(),
          meta: { source: draft.source, itemsTotal: draft.itemsTotal },
        },
        ...prev.analytics,
      ],
    }));
  };

  const confirmDemoOrder: AppContextValue['confirmDemoOrder'] = (params) => {
    const draft = state.checkoutDraft;
    if (!draft) {
      return { orderId: state.lastOrderId ?? 'PP-DEMO-0000', alreadyProcessed: true };
    }

    if (state.confirmedIdempotencyKeys.includes(draft.idempotencyKey)) {
      const existing = state.transactions.find((t) => t.id === `tx-${draft.idempotencyKey}`);
      return {
        orderId: existing?.orderId ?? state.lastOrderId ?? 'PP-DEMO-ORDER',
        alreadyProcessed: true,
      };
    }

    const orderId = `PP-${new Date().getFullYear().toString().slice(-2)}${String(
      new Date().getMonth() + 1
    ).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const merchantNames = Array.from(new Set(draft.merchantSplit.map((m) => m.merchantId)));
    const merchantDisplay =
      merchantNames.length === 1
        ? merchantNames[0].charAt(0).toUpperCase() + merchantNames[0].slice(1)
        : `${merchantNames.length} Platforms`;

    const totalSaved = Math.max(0, draft.usualTotal - params.finalPayable);
    const rawPriceComparisonSavings = Math.min(
      Math.max(0, draft.usualTotal - draft.itemsTotal - draft.bulkSavings),
      Math.max(0, totalSaved - params.instantDiscount - draft.bulkSavings)
    );
    const reconciledDeliverySavings = Math.max(
      0,
      totalSaved - rawPriceComparisonSavings - draft.bulkSavings - params.instantDiscount
    );

    const tx: TransactionRecord = {
      id: `tx-${draft.idempotencyKey}`,
      orderId,
      title: draft.title,
      merchantName:
        merchantDisplay === 'Bigbasket'
          ? 'BigBasket'
          : merchantDisplay === 'Instamart'
          ? 'Swiggy Instamart'
          : merchantDisplay,
      merchantId: merchantNames.length === 1 ? merchantNames[0] : undefined,
      categoryId: draft.budgetCategoryId,
      date: new Date().toISOString(),
      amountPaid: params.finalPayable,
      usualBaseline: draft.usualTotal,
      priceComparisonSavings: rawPriceComparisonSavings,
      bulkSavings: draft.bulkSavings,
      instantDiscount: params.instantDiscount,
      deliverySavings: reconciledDeliverySavings,
      expectedCashback: params.expectedCashback,
      cashbackReceived: false,
      paymentMethodId: params.paymentMethodId,
      paymentMethodName: params.paymentMethodName,
      status: 'confirmed',
      itemsSummary: `${draft.items.reduce((s, i) => s + i.quantity, 0)} items • ${draft.strategyLabel}`,
      isEssentialsOrder: draft.source === 'essentials',
    };

    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      confirmedIdempotencyKeys: [...prev.confirmedIdempotencyKeys, draft.idempotencyKey],
      lastOrderId: orderId,
      checkoutDraft: null,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Demo order ${orderId} confirmed`,
          message: `Paid ₹${params.finalPayable.toLocaleString('en-IN')} and saved ₹${totalSaved.toLocaleString('en-IN')} vs usual cost.`,
          timestamp: new Date().toISOString(),
          read: false,
          type: 'order',
          actionRoute: '/transactions',
        },
        ...prev.notifications,
      ],
      analytics: [
        {
          id: `evt-${Date.now()}`,
          name: 'demo_order_confirmed',
          timestamp: new Date().toISOString(),
          meta: {
            orderId,
            paid: params.finalPayable,
            savings: totalSaved,
          },
        },
        ...prev.analytics,
      ],
    }));

    return { orderId, alreadyProcessed: false };
  };

  const startScanPayment = (draft: ScanPaymentDraft) => {
    setState((prev) => ({
      ...prev,
      scanDraft: draft,
    }));
  };

  const confirmDemoScanPayment: AppContextValue['confirmDemoScanPayment'] = (params) => {
    const draft = state.scanDraft;
    if (!draft) {
      return {
        txId: '',
        orderId: state.lastOrderId ?? 'PP-QR-DEMO',
        alreadyProcessed: true,
      };
    }

    if (state.confirmedIdempotencyKeys.includes(draft.idempotencyKey)) {
      const existing = state.transactions.find((t) => t.id === `tx-${draft.idempotencyKey}`);
      return {
        txId: existing?.id ?? '',
        orderId: existing?.orderId ?? state.lastOrderId ?? 'PP-QR-DEMO',
        alreadyProcessed: true,
      };
    }

    const cleanAmount = Math.max(1, Math.round(params.amount));
    const orderId = `PP-QR-${Math.floor(1000 + Math.random() * 9000)}`;
    const txId = `tx-${draft.idempotencyKey}`;

    const tx: TransactionRecord = {
      id: txId,
      orderId,
      title: `UPI QR • ${draft.payeeName}`,
      merchantName: draft.payeeName,
      categoryId: params.categoryId,
      date: new Date().toISOString(),
      amountPaid: cleanAmount,
      usualBaseline: cleanAmount,
      priceComparisonSavings: 0,
      bulkSavings: 0,
      instantDiscount: 0,
      deliverySavings: 0,
      expectedCashback: 0,
      cashbackReceived: false,
      paymentMethodId: 'upi',
      paymentMethodName: 'UPI (Demo QR)',
      status: 'confirmed',
      itemsSummary: params.note?.trim()
        ? `${params.note.trim()} • ${draft.upiId}`
        : `Offline UPI payment to ${draft.upiId}`,
      paymentChannel: 'offline_qr',
      upiId: draft.upiId,
    };

    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      confirmedIdempotencyKeys: [...prev.confirmedIdempotencyKeys, draft.idempotencyKey],
      lastOrderId: orderId,
      scanDraft: null,
      notifications: [
        {
          id: `notif-qr-${Date.now()}`,
          title: `Paid ₹${cleanAmount.toLocaleString('en-IN')} to ${draft.payeeName}`,
          message: `Demo QR payment recorded under ${
            prev.budgets.find((b) => b.id === params.categoryId)?.name ?? params.categoryId
          }.`,
          timestamp: new Date().toISOString(),
          read: false,
          type: 'order',
          actionRoute: '/transactions',
        },
        ...prev.notifications,
      ],
      analytics: [
        {
          id: `evt-${Date.now()}`,
          name: 'demo_order_confirmed',
          timestamp: new Date().toISOString(),
          meta: { channel: 'offline_qr', paid: cleanAmount, orderId },
        },
        ...prev.analytics,
      ],
    }));

    return { txId, orderId, alreadyProcessed: false };
  };

  const cancelDemoOrder = (transactionId: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === transactionId);
      if (!target || target.status === 'cancelled') return prev;
      return {
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === transactionId ? { ...t, status: 'cancelled' } : t
        ),
        notifications: [
          {
            id: `notif-cancel-${Date.now()}`,
            title: `Order ${target.orderId ?? target.title} cancelled`,
            message: `Reversed ₹${target.amountPaid.toLocaleString('en-IN')} back to your budget.`,
            timestamp: new Date().toISOString(),
            read: false,
            type: 'budget',
            actionRoute: '/budget',
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const markCashbackReceived = (transactionId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === transactionId ? { ...t, cashbackReceived: true } : t
      ),
    }));
  };

  const createSavingsGoal: AppContextValue['createSavingsGoal'] = (goalInput) => {
    const goal: SavingsGoal = {
      ...goalInput,
      id: `goal-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      goals: [goal, ...prev.goals],
      analytics: [
        {
          id: `evt-${Date.now()}`,
          name: 'savings_goal_created',
          timestamp: new Date().toISOString(),
          meta: { name: goal.name, target: goal.targetAmount },
        },
        ...prev.analytics,
      ],
    }));
  };

  const allocateBudgetSavingsToGoal: AppContextValue['allocateBudgetSavingsToGoal'] = ({
    fromCategoryId,
    goalId,
    amount,
    orderId,
  }) => {
    const cleanAmount = Math.round(amount);
    if (cleanAmount <= 0) {
      return { ok: false, error: 'Allocation amount must be greater than ₹0.' };
    }
    if (orderId && state.allocatedOrderIds.includes(orderId)) {
      return { ok: false, error: 'Savings from this order have already been allocated.' };
    }

    const catSummary = budgetOverview.categorySummaries.find(
      (c) => c.category.id === fromCategoryId
    );
    if (!catSummary) {
      return { ok: false, error: 'Budget category not found.' };
    }
    if (catSummary.remaining < cleanAmount) {
      return {
        ok: false,
        error: `Only ₹${Math.max(0, catSummary.remaining).toLocaleString('en-IN')} remains available in ${catSummary.category.name}.`,
      };
    }

    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) => {
        if (b.id === fromCategoryId) {
          return { ...b, allocated: Math.max(0, b.allocated - cleanAmount) };
        }
        if (b.id === 'emergency_savings') {
          return { ...b, allocated: b.allocated + cleanAmount };
        }
        return b;
      }),
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, savedAmount: g.savedAmount + cleanAmount } : g
      ),
      allocatedOrderIds: orderId
        ? [...prev.allocatedOrderIds, orderId]
        : prev.allocatedOrderIds,
      notifications: [
        {
          id: `notif-goal-${Date.now()}`,
          title: `Allocated ₹${cleanAmount.toLocaleString('en-IN')} to goal`,
          message: `Transferred unused ${catSummary.category.name} balance to Protected Savings without double-counting.`,
          timestamp: new Date().toISOString(),
          read: false,
          type: 'wealth',
          actionRoute: '/wealth',
        },
        ...prev.notifications,
      ],
      analytics: [
        {
          id: `evt-${Date.now()}`,
          name: 'savings_allocated',
          timestamp: new Date().toISOString(),
          meta: { amount: cleanAmount, goalId },
        },
        ...prev.analytics,
      ],
    }));

    return { ok: true };
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const value: AppContextValue = {
    state,
    windowWidth,
    isActualMobileDevice,
    isMobileViewport,
    desktopDisplayMode,
    setDesktopDisplayMode,
    isDesktopFullView,
    canInstallPrompt: Boolean(deferredInstallPrompt),
    triggerPwaInstall,
    guidedDemoOpen,
    setGuidedDemoOpen,
    budgetOverview,
    basketOptimisation,
    realisedSavingsThisMonth,
    totalLifetimeRealisedSavings,
    monthlySavingsHistory,
    unreadNotificationCount,
    recordSearch,
    setShowOnboarding,
    updateProfile,
    completeOnboarding,
    setDeliveryPreference,
    setCycleDaysOverride,
    resetDemoData,
    updateBudgetCategory,
    addCustomBudgetCategory,
    deleteCustomBudgetCategory,
    reallocateBudget,
    updateCategoryAlertThreshold,
    addManualExpense,
    addToBasket,
    removeFromBasket,
    updateBasketItem,
    setBasketFrequency,
    saveCurrentBasketSnapshot,
    loadBasketSnapshot,
    startCheckout,
    confirmDemoOrder,
    startScanPayment,
    confirmDemoScanPayment,
    cancelDemoOrder,
    markCashbackReceived,
    createSavingsGoal,
    allocateBudgetSavingsToGoal,
    markAllNotificationsRead,
    markNotificationRead,
    trackEvent,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
