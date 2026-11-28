import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  Info,
  Plane,
  PlusCircle,
  QrCode,
  Repeat,
  Search,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  Ticket,
  TrainFront,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { isSameBillingMonth } from '../engines/budgetEngine';
import { formatDateShort, formatINR } from '../utils/format';
import { BudgetIcon } from '../components/BudgetIcon';
import { PRODUCTS } from '../data/catalog';
import { PAYMENT_OFFERS } from '../data/merchants';
import { ProductImage } from '../components/ProductImage';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    isDesktopFullView,
    budgetOverview,
    basketOptimisation,
    realisedSavingsThisMonth,
    recordSearch,
    trackEvent,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showCalcExplainer, setShowCalcExplainer] = useState(false);

  const recommended = basketOptimisation.recommended;
  const usualBasketTotal = recommended?.usualTotal ?? 5000;
  const optimisedCheckoutTotal = recommended?.finalPayable ?? 4200;
  const potentialEssentialsSavings = recommended?.totalSavingsVsUsual ?? 800;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      recordSearch(q);
      trackEvent('product_searched', { query: q, source: 'home' });
    }
    navigate(q ? `/compare?q=${encodeURIComponent(q)}` : '/compare');
  };

  const quickActions = [
    { label: 'Scan & Pay', icon: QrCode, onClick: () => navigate('/scan'), accent: true },
    { label: 'Essentials', icon: ShoppingBasket, onClick: () => navigate('/essentials') },
    { label: 'Best Offers', icon: Tag, onClick: () => navigate('/offers') },
    { label: 'Add Expense', icon: PlusCircle, onClick: () => navigate('/budget?action=add') },
  ];

  const quickCategories = [
    { label: 'Groceries', icon: ShoppingBasket, tint: '#E6EFE3', iconColor: '#103E32', onClick: () => navigate('/essentials'), badge: null },
    { label: 'Shopping', icon: ShoppingBag, tint: '#FFF0E8', iconColor: '#B93822', onClick: () => navigate('/compare'), badge: null },
    { label: 'Food', icon: Utensils, tint: '#FEF3C7', iconColor: '#B45309', onClick: () => navigate('/budget?category=food'), badge: null },
    { label: 'Flights', icon: Plane, tint: '#EFF6FF', iconColor: '#1D4ED8', onClick: () => navigate('/roadmap?module=flights'), badge: 'Soon' },
    { label: 'Trains', icon: TrainFront, tint: '#F3E8FF', iconColor: '#6D28D9', onClick: () => navigate('/roadmap?module=trains'), badge: 'Soon' },
    { label: 'Tickets', icon: Ticket, tint: '#FCE7F3', iconColor: '#BE185D', onClick: () => navigate('/roadmap?module=tickets'), badge: 'Soon' },
    { label: 'Cards', icon: CreditCard, tint: '#E6EFE3', iconColor: '#006B45', onClick: () => navigate('/offers'), badge: null },
    { label: 'Investments', icon: TrendingUp, tint: '#ECFDF5', iconColor: '#047857', onClick: () => navigate('/wealth'), badge: 'Edu' },
  ];

  const featuredProducts = PRODUCTS.filter((p) => !p.isEssentialDefault)
    .map((p) => {
      const best = p.listings
        .filter((l) => l.inStock)
        .sort((a, b) => a.listedPrice - b.listedPrice)[0];
      const save = best ? Math.max(0, p.usualPrice - best.listedPrice) : 0;
      return { product: p, best, save };
    })
    .filter((x) => x.best && x.save > 0)
    .sort((a, b) => b.save - a.save)
    .slice(0, 3);

  const activeOffers = PAYMENT_OFFERS.filter(
    (o) => o.expiryDate >= new Date().toISOString().slice(0, 10)
  ).slice(0, 2);

  const recentTransactions = state.transactions
    .filter((t) => t.status === 'confirmed' && isSameBillingMonth(t.date))
    .slice(0, 3);

  return (
    <div className="space-y-3.5">
      {/* Greeting */}
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#68746D]">
          {getGreeting()}, {state.profile.name.split(' ')[0]}
        </p>
        <h1 className="font-editorial text-[22px] sm:text-2xl text-[#103E32] leading-tight">
          Make every rupee work.
        </h1>
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#68746D] mt-0.5">
          Plan. Compare. Pay. Save. Grow.
        </p>
      </div>

      {/* Dark Forest-Green Balance Summary Card */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#103E32] via-[#0D382D] to-[#082D23] text-[#F8F6F0] p-4 sm:p-5 shadow-sm"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 260 180"
          className="absolute -right-6 -top-4 w-48 h-36 pointer-events-none opacity-20"
        >
          <path
            d="M170,0 C120,40 130,90 190,120 C235,142 250,165 235,180 L260,180 L260,0 Z"
            fill="#91EFBC"
            fillOpacity="0.24"
          />
        </svg>

        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#C7D7CE] font-medium">
              Available to spend this month
            </span>
            <button
              type="button"
              onClick={() => navigate('/budget')}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/10 text-[#91EFBC] hover:bg-white/15 tabular-nums transition-colors"
            >
              {budgetOverview.remainingDaysInCycle === 0
                ? 'Resets today'
                : `${budgetOverview.remainingDaysInCycle} days left`}
            </button>
          </div>

          {budgetOverview.isOverspentOverall ? (
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-[#FF785E]">
                {formatINR(-budgetOverview.overspentAmount)}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-[#FF785E]/20 text-[#FFB4A5] font-semibold">
                Overspent
              </span>
            </div>
          ) : (
            <div className="text-[32px] font-bold tracking-tight tabular-nums leading-none">
              {formatINR(budgetOverview.availableDiscretionaryBalance)}
            </div>
          )}

          <div className="pt-3 border-t border-white/15 grid grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] text-[#C7D7CE]">Daily allowance</div>
              {budgetOverview.isOverspentOverall ? (
                <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#FFB4A5]">
                  <AlertTriangle className="w-3.5 h-3.5" /> Rebalance needed
                </div>
              ) : (
                <>
                  <div className="mt-0.5 text-lg font-bold tabular-nums text-white">
                    {formatINR(budgetOverview.dailySafeToSpend)}
                    <span className="text-[11px] font-normal text-[#C7D7CE] ml-0.5">/day</span>
                  </div>
                  <div className="text-[10px] text-[#91EFBC] tabular-nums">
                    {budgetOverview.upcomingCommittedEssentials > 0
                      ? 'After essentials reserve'
                      : 'Essentials covered'}
                  </div>
                </>
              )}
            </div>

            <div className="pl-3 border-l border-white/15">
              <div className="text-[11px] text-[#C7D7CE]">Saved this month</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums text-[#91EFBC]">
                {formatINR(realisedSavingsThisMonth)}
              </div>
              <div className="text-[10px] text-[#C7D7CE]">Recorded demo savings</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCalcExplainer((s) => !s)}
            className="pt-2 border-t border-white/10 w-full flex items-center justify-between text-[11px] text-[#C7D7CE] hover:text-white"
          >
            <span className="inline-flex items-center gap-1">
              <Info className="w-3 h-3 text-[#91EFBC]" />
              Daily allowance &amp; essentials reserve breakdown
            </span>
            {showCalcExplainer ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showCalcExplainer && (
            <div className="rounded-xl bg-black/25 p-2.5 text-[11px] text-[#E6EFE3] space-y-1 tabular-nums">
              {budgetOverview.upcomingCommittedEssentials > 0 ? (
                <p>
                  Discretionary ({formatINR(budgetOverview.availableDiscretionaryBalance)}) −
                  Essentials reserve ({formatINR(budgetOverview.upcomingCommittedEssentials)}) ={' '}
                  <strong>{formatINR(budgetOverview.freeToSpendAfterUpcoming)}</strong> ÷{' '}
                  {Math.max(1, budgetOverview.remainingDaysInCycle)} days ={' '}
                  <strong className="text-[#91EFBC]">
                    {formatINR(budgetOverview.dailySafeToSpend)}/day
                  </strong>{' '}
                  ({formatINR(budgetOverview.dailyBeforeEssentialsReserve)}/day before reserve).
                </p>
              ) : (
                <p>
                  Discretionary ({formatINR(budgetOverview.availableDiscretionaryBalance)}) ÷{' '}
                  {Math.max(1, budgetOverview.remainingDaysInCycle)} days ={' '}
                  <strong className="text-[#91EFBC]">
                    {formatINR(budgetOverview.dailySafeToSpend)}/day
                  </strong>
                  . Planned monthly essentials covered for this cycle.
                </p>
              )}
            </div>
          )}
        </div>
      </motion.section>

      {/* Compact Search Bar */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <Search className="w-4 h-4 text-[#68746D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search products, brands and offers"
          className="w-full min-h-[42px] bg-white border border-[#E2E6DF] rounded-xl pl-10 pr-12 py-2 text-xs sm:text-sm text-[#17231D] placeholder:text-[#68746D] focus:outline-none focus:border-[#103E32]"
        />
        <button
          type="button"
          onClick={() => navigate('/scan')}
          aria-label="Open QR Scanner"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[#E6EFE3] text-[#103E32] flex items-center justify-center hover:bg-[#d7e6d3]"
        >
          <QrCode className="w-4 h-4" />
        </button>
      </form>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-4 gap-2">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.label}
              type="button"
              onClick={act.onClick}
              className={`min-h-[44px] rounded-xl px-1.5 py-2 flex flex-col items-center justify-center gap-1 border text-[10px] font-semibold transition-colors ${
                act.accent
                  ? 'bg-[#006B45] text-white border-[#006B45]'
                  : 'bg-white text-[#17231D] border-[#E2E6DF] hover:border-[#103E32]/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{act.label}</span>
            </button>
          );
        })}
      </div>

      {/* Prominent Monthly Essentials Savings Recommendation */}
      <section className="rounded-2xl bg-[#FFF0E8] border border-[#F6D3C9] p-4 space-y-3 shadow-2xs">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#B93822]">
                Monthly Essentials
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E6EFE3] text-[#103E32] tabular-nums">
                Save {formatINR(potentialEssentialsSavings)}
              </span>
            </div>
            <h2 className="font-editorial text-lg text-[#17231D] leading-snug">
              Your monthly essentials could cost {formatINR(potentialEssentialsSavings)} less.
            </h2>
            <div className="text-[11px] text-[#68746D] tabular-nums space-y-0.5">
              <div>
                Usual basket:{' '}
                <span className="line-through text-[#17231D]">
                  {formatINR(usualBasketTotal)}
                </span>
              </div>
              <div>
                Optimised checkout:{' '}
                <strong className="text-[#103E32]">{formatINR(optimisedCheckoutTotal)}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center -space-x-3 shrink-0 pt-1">
            <img
              src="/images/products/ess-atta-10kg.jpg"
              alt="Aashirvaad Atta"
              className="w-12 h-14 rounded-lg bg-white border border-[#E2E6DF] object-contain p-0.5 shadow-xs rotate-[-4deg]"
            />
            <img
              src="/images/products/ess-dal-3kg.jpg"
              alt="Tata Sampann Dal"
              className="w-12 h-14 rounded-lg bg-white border border-[#E2E6DF] object-contain p-0.5 shadow-xs z-10"
            />
            <img
              src="/images/products/ess-detergent-3kg.jpg"
              alt="Surf Excel"
              className="w-12 h-14 rounded-lg bg-white border border-[#E2E6DF] object-contain p-0.5 shadow-xs rotate-[4deg]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/essentials')}
          className="w-full min-h-[44px] inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#103E32] text-white text-xs sm:text-sm font-semibold hover:bg-[#082D23] transition-colors"
        >
          <span>Optimise my basket</span>
          <ArrowRight className="w-4 h-4 text-[#91EFBC]" />
        </button>
      </section>

      {/* Category Grid */}
      <section aria-label="Categories">
        <div
          className={
            isDesktopFullView
              ? 'grid grid-cols-4 md:grid-cols-8 gap-2.5'
              : 'grid grid-cols-4 gap-2'
          }
        >
          {quickCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={cat.onClick}
                className="relative min-h-[68px] flex flex-col items-center justify-center rounded-xl bg-white border border-[#E2E6DF] hover:border-[#103E32]/40 py-2 px-1 transition-colors"
              >
                {cat.badge && (
                  <span className="absolute top-1 right-1 text-[8px] font-bold px-1 rounded bg-[#F8F6F0] text-[#68746D] border border-[#E2E6DF]">
                    {cat.badge}
                  </span>
                )}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: cat.tint, color: cat.iconColor }}
                >
                  <Icon className="w-4 h-4 stroke-[2]" />
                </div>
                <span className="mt-1 text-[10px] font-medium text-[#17231D] text-center leading-tight">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Monthly Budgets */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-lg text-[#17231D]">Monthly budgets</h2>
          <button
            onClick={() => navigate('/budget')}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#103E32] hover:underline"
          >
            Manage <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          {budgetOverview.discretionarySummaries.slice(0, 4).map((item) => {
            const isGrocery = item.category.id === 'groceries';
            const barPct = Math.min(100, item.percentUsed);
            const barColor =
              item.status === 'overspent'
                ? 'bg-[#FF785E]'
                : item.status === 'near_limit'
                ? 'bg-[#D97706]'
                : 'bg-[#006B45]';

            return (
              <button
                key={item.category.id}
                onClick={() =>
                  navigate(isGrocery ? '/essentials' : `/budget?category=${item.category.id}`)
                }
                className="w-full text-left bg-white border border-[#E2E6DF] rounded-xl p-3 hover:border-[#103E32]/40 transition-colors flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
                  <BudgetIcon iconKey={item.category.iconKey} className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#17231D] truncate">
                      {item.category.name}
                    </span>
                    <span className="text-[11px] text-[#68746D] tabular-nums shrink-0">
                      {formatINR(item.spent)} / {formatINR(item.category.allocated)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E6EFE3] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>

                <span
                  className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                    item.status === 'overspent'
                      ? 'bg-[#FFF0E8] text-[#B93822]'
                      : 'bg-[#E6EFE3] text-[#103E32]'
                  }`}
                >
                  {item.remaining < 0
                    ? `-${formatINR(Math.abs(item.remaining))}`
                    : `${formatINR(item.remaining)} left`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recommended Products + Sample Offers + Recurring + Recent Transactions */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-[#17231D]">Smart price drops</h3>
            <p className="text-[10px] text-[#68746D]">Simulated sample prices</p>
          </div>
          <button
            onClick={() => navigate('/compare')}
            className="text-xs font-semibold text-[#103E32] hover:underline"
          >
            See all
          </button>
        </div>

        <div className="divide-y divide-[#E2E6DF]">
          {featuredProducts.map(({ product, best, save }) => (
            <button
              key={product.id}
              onClick={() => navigate(`/product/${product.id}`)}
              className="w-full py-2 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-2.5 text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ProductImage
                  src={product.image}
                  alt={product.name}
                  category={product.category}
                  className="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#17231D] truncate">
                    {product.name}
                  </div>
                  <div className="text-[10px] text-[#68746D]">{product.packSize}</div>
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <div className="text-xs font-bold text-[#103E32]">
                  {formatINR(best!.listedPrice)}
                </div>
                <div className="text-[10px] font-semibold text-[#B93822]">
                  Save {formatINR(save)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#17231D]">Sample card offers</h3>
          <button
            onClick={() => navigate('/offers')}
            className="text-xs font-semibold text-[#103E32] hover:underline"
          >
            View offers
          </button>
        </div>
        {activeOffers.map((offer) => (
          <button
            key={offer.id}
            onClick={() => navigate('/offers')}
            className="w-full text-left rounded-xl bg-[#F8F6F0] border border-[#E2E6DF] p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#103E32]">{offer.title}</span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#E6EFE3] text-[#103E32]">
                {offer.benefitTiming === 'instant' ? 'Instant' : 'Cashback'}
              </span>
            </div>
            <p className="text-[10px] text-[#68746D] mt-0.5">{offer.description}</p>
          </button>
        ))}
      </section>

      <button
        onClick={() => navigate('/essentials')}
        className="w-full text-left bg-white border border-[#E2E6DF] rounded-2xl p-3.5 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
            <Repeat className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#17231D]">Recurring essentials</div>
            <div className="text-[10px] text-[#68746D] capitalize truncate">
              {state.basketFrequency} • {state.basket.length} items • Est.{' '}
              {formatINR(optimisedCheckoutTotal)}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#68746D] shrink-0" />
      </button>

      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#17231D]">Recent transactions</h3>
          <button
            onClick={() => navigate('/transactions')}
            className="text-xs font-semibold text-[#103E32] hover:underline"
          >
            History
          </button>
        </div>
        <div className="divide-y divide-[#E2E6DF]">
          {recentTransactions.map((tx) => (
            <div key={tx.id} className="py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-[#17231D] truncate">{tx.title}</div>
                <div className="text-[10px] text-[#68746D]">
                  {tx.merchantName} • {formatDateShort(tx.date)}
                </div>
              </div>
              <span className="font-bold text-[#17231D] tabular-nums shrink-0">
                {formatINR(tx.amountPaid)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
