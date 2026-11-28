export type MerchantId =
  | 'blinkit'
  | 'zepto'
  | 'instamart'
  | 'bigbasket'
  | 'amazon'
  | 'flipkart';

export type ProductCategory =
  | 'groceries'
  | 'personal_care'
  | 'household'
  | 'electronics';

export type BudgetCategoryId =
  | 'groceries'
  | 'food'
  | 'shopping'
  | 'travel'
  | 'personal_care'
  | 'entertainment'
  | 'rent_bills'
  | 'emergency_savings'
  | string;

export type DeliveryPreference =
  | 'under_20_min'
  | 'same_day'
  | 'tomorrow'
  | 'lowest_price';

export type PaymentMethodType = 'credit_card' | 'debit_card' | 'upi';

export interface PaymentMethod {
  id: string;
  name: string;
  shortName: string;
  bank: string;
  type: PaymentMethodType;
  network: string;
  accentColor: string;
  tagline: string;
}

export interface MerchantInfo {
  id: MerchantId;
  name: string;
  shortName: string;
  color: string;
  bgTint: string;
  minOrderForFreeDelivery: number;
  baseDeliveryFee: number;
  handlingFee: number;
  typicalEtaLabel: string;
  typicalEtaMinutes: number;
  deliveryTier: 'quick' | 'same_day' | 'scheduled';
}

export interface MerchantOfferListing {
  merchantId: MerchantId;
  listedPrice: number;
  mrp: number;
  deliveryFeeOverride?: number;
  handlingFeeOverride?: number;
  etaMinutes: number;
  etaLabel: string;
  inStock: boolean;
  offerText?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  budgetCategoryId: BudgetCategoryId;
  packSize: string;
  unitAmount: number;
  unitLabel: 'kg' | 'L' | 'unit' | 'pack' | 'ml' | 'g';
  image: string;
  description: string;
  usualPrice: number;
  isEssentialDefault?: boolean;
  variants?: { label: string; multiplier: number }[];
  listings: MerchantOfferListing[];
}

export interface PaymentOffer {
  id: string;
  title: string;
  description: string;
  paymentMethodId: string;
  eligibleMerchants: MerchantId[] | 'all';
  minTransactionValue: number;
  discountType: 'percent' | 'flat';
  discountValue: number;
  maxDiscountCap: number;
  benefitTiming: 'instant' | 'cashback';
  eligibleCategories: ProductCategory[] | 'all';
  expiryDate: string; // YYYY-MM-DD
  stackable: boolean;
  priority?: number;
}

export interface BudgetCategory {
  id: BudgetCategoryId;
  name: string;
  allocated: number;
  type: 'discretionary' | 'fixed' | 'savings';
  iconKey: string;
  alertThresholdPct: number;
  isCustom?: boolean;
}

export interface BasketItem {
  id: string;
  productId: string;
  name: string;
  brand: string;
  packSize: string;
  unitAmount: number;
  unitLabel: string;
  image: string;
  quantity: number;
  usualUnitPrice: number;
  isEssential: boolean;
  allowSubstitution: boolean;
  preferredMerchant?: MerchantId;
}

export type RecurringFrequency = 'monthly' | 'biweekly' | 'weekly';

export interface SavedBasketSnapshot {
  id: string;
  name: string;
  savedAt: string;
  frequency: RecurringFrequency;
  items: BasketItem[];
  totalUsual: number;
  totalOptimised: number;
}

export interface TransactionRecord {
  id: string;
  orderId?: string;
  title: string;
  merchantName: string;
  merchantId?: MerchantId;
  categoryId: BudgetCategoryId;
  date: string; // ISO string
  amountPaid: number;
  usualBaseline: number;
  priceComparisonSavings: number;
  bulkSavings: number;
  instantDiscount: number;
  deliverySavings: number;
  expectedCashback: number;
  cashbackReceived: boolean;
  paymentMethodId: string;
  paymentMethodName: string;
  status: 'confirmed' | 'cancelled';
  itemsSummary?: string;
  isEssentialsOrder?: boolean;
  paymentChannel?: 'online' | 'offline_qr' | 'manual';
  upiId?: string;
}

export interface ScanPaymentDraft {
  payeeName: string;
  upiId: string;
  amount: number | null;
  note?: string;
  categoryId: BudgetCategoryId;
  rawSource: 'qr' | 'manual' | 'demo';
  idempotencyKey: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetMonths: number;
  category: 'emergency' | 'education' | 'travel' | 'gadget' | 'home' | 'custom';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'insight' | 'budget' | 'order' | 'wealth';
  actionRoute?: string;
}

export interface AnalyticsEvent {
  id: string;
  name:
    | 'onboarding_completed'
    | 'product_searched'
    | 'comparison_viewed'
    | 'basket_optimised'
    | 'payment_offer_selected'
    | 'checkout_started'
    | 'demo_order_confirmed'
    | 'savings_allocated'
    | 'savings_goal_created';
  timestamp: string;
  meta?: Record<string, string | number | boolean>;
}

export interface UserProfile {
  name: string;
  monthlyIncome: number;
  salaryDate: number; // 1-28
  fixedExpenses: number;
  savingsCommitment: number;
  ownedPaymentMethodIds: string[];
  memberships: string[];
  onboardingCompleted: boolean;
  deliveryPreference: DeliveryPreference;
}

export interface CheckoutDraft {
  source: 'essentials' | 'product';
  title: string;
  strategyLabel: string;
  budgetCategoryId: BudgetCategoryId;
  productCategory: ProductCategory;
  items: {
    productId: string;
    name: string;
    packSize: string;
    quantity: number;
    merchantId: MerchantId;
    unitPrice: number;
    usualUnitPrice: number;
    etaLabel: string;
    image: string;
  }[];
  merchantSplit: {
    merchantId: MerchantId;
    subtotal: number;
    deliveryFee: number;
    handlingFee: number;
    etaLabel: string;
    itemCount: number;
  }[];
  usualTotal: number;
  itemsTotal: number;
  deliveryTotal: number;
  handlingTotal: number;
  deliverySavings: number;
  bulkSavings: number;
  idempotencyKey: string;
}
