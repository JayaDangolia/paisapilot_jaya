import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Filter,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { MERCHANTS } from '../data/merchants';
import { useApp } from '../context/AppContext';
import { calculateBestPaymentOption } from '../engines/pricingEngine';
import { ProductCategory } from '../types';
import { formatINR } from '../utils/format';
import { ProductImage } from '../components/ProductImage';
import { BottomSheet } from '../components/BottomSheet';

const CATEGORY_TABS: { id: ProductCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'groceries', label: 'Groceries' },
  { id: 'personal_care', label: 'Personal Care' },
  { id: 'household', label: 'Home' },
  { id: 'electronics', label: 'Tech' },
];

export const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    state,
    isActualMobileDevice,
    isDesktopFullView,
    basketOptimisation,
    addToBasket,
    recordSearch,
    trackEvent,
  } = useApp();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState<ProductCategory | 'all'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | '20m' | 'same_day' | 'tomorrow'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(2500);
  const [inStockOnly, setInStockOnly] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<'effective_price' | 'fastest' | 'savings'>('effective_price');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    if (paramQ !== query) setQuery(paramQ);
  }, [searchParams]);

  const brands = useMemo(() => {
    const set = new Set(PRODUCTS.map((p) => p.brand));
    return ['all', ...Array.from(set).sort()];
  }, []);

  const enrichedProducts = useMemo(() => {
    return PRODUCTS.map((product) => {
      const candidateListings = product.listings.filter((l) => {
        if (inStockOnly && !l.inStock) return false;
        if (deliveryFilter === '20m' && l.etaMinutes > 20) return false;
        if (deliveryFilter === 'same_day' && l.etaMinutes > 360) return false;
        return true;
      });

      const evaluated = candidateListings.map((listing) => {
        const info = MERCHANTS[listing.merchantId];
        const deliveryFee =
          listing.listedPrice >= info.minOrderForFreeDelivery ? 0 : info.baseDeliveryFee;
        const pay = calculateBestPaymentOption({
          merchantSubtotals: { [listing.merchantId]: listing.listedPrice },
          deliveryAndHandlingTotal: deliveryFee + info.handlingFee,
          categories: [product.category],
          ownedPaymentIds: state.profile.ownedPaymentMethodIds,
        });
        return {
          listing,
          effectiveCost: pay.effectiveNetCost,
          finalPayable: pay.finalPayable,
        };
      });

      const bestByPrice = [...evaluated].sort((a, b) => a.effectiveCost - b.effectiveCost)[0] ?? null;
      const fastest = [...evaluated].sort(
        (a, b) => a.listing.etaMinutes - b.listing.etaMinutes
      )[0] ?? null;

      const bestDisplay = sortBy === 'fastest' ? fastest ?? bestByPrice : bestByPrice;
      const savingsVsUsual = bestByPrice
        ? Math.max(0, product.usualPrice - bestByPrice.listing.listedPrice)
        : 0;

      return {
        product,
        bestByPrice,
        fastest,
        bestDisplay,
        savingsVsUsual,
        merchantCount: candidateListings.length,
      };
    });
  }, [inStockOnly, deliveryFilter, sortBy, state.profile.ownedPaymentMethodIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedProducts
      .filter(({ product, bestDisplay }) => {
        if (category !== 'all' && product.category !== category) return false;
        if (brandFilter !== 'all' && product.brand !== brandFilter) return false;
        if (!bestDisplay) return false;
        if (bestDisplay.listing.listedPrice > maxPrice) return false;
        if (q) {
          const hay = `${product.name} ${product.brand} ${product.category} ${product.packSize}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'fastest') {
          return (
            (a.fastest?.listing.etaMinutes ?? 9999) -
            (b.fastest?.listing.etaMinutes ?? 9999)
          );
        }
        if (sortBy === 'savings') {
          return b.savingsVsUsual - a.savingsVsUsual;
        }
        return (
          (a.bestByPrice?.effectiveCost ?? 99999) -
          (b.bestByPrice?.effectiveCost ?? 99999)
        );
      });
  }, [enrichedProducts, query, category, brandFilter, maxPrice, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setSearchParams({});
    setCategory('all');
    setBrandFilter('all');
    setDeliveryFilter('all');
    setMaxPrice(2500);
    setInStockOnly(true);
  };

  const basketCount = state.basket.reduce((s, i) => s + i.quantity, 0);
  const basketTotal =
    basketOptimisation.recommended?.finalPayable ??
    state.basket.reduce((s, i) => s + i.usualUnitPrice * i.quantity, 0);

  return (
    <div className={`space-y-3 ${basketCount > 0 ? 'pb-28' : ''}`}>
      {/* Compact Header matching reference */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D]"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-editorial text-xl text-[#103E32] leading-tight">Compare Prices</h1>
            <p className="text-[10px] text-[#68746D]">Simulated sample prices across 6 apps</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/essentials')}
          className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white border border-[#E2E6DF] text-[#103E32]"
          aria-label="Open smart basket"
        >
          <ShoppingCart className="w-4 h-4" />
          {basketCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#006B45] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
              {basketCount}
            </span>
          )}
        </button>
      </header>

      {/* Search & Filter */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#68746D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const v = e.target.value;
              setQuery(v);
              setSearchParams(v ? { q: v } : {});
            }}
            onBlur={() => {
              if (query.trim()) {
                recordSearch(query.trim());
                trackEvent('product_searched', { query: query.trim() });
              }
            }}
            placeholder="Search Colgate, Dove, Amul..."
            className="w-full min-h-[42px] bg-white border border-[#E2E6DF] rounded-xl pl-9 pr-8 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#103E32]"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setSearchParams({});
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#68746D]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFilterSheetOpen(true)}
          className="min-w-[42px] min-h-[42px] px-3 rounded-xl bg-white border border-[#E2E6DF] text-[#103E32] flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0"
          aria-label="Filter and sort"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`shrink-0 min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
              category === tab.id
                ? 'bg-[#103E32] text-white border-[#103E32]'
                : 'bg-white text-[#17231D] border-[#E2E6DF]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {addedToast && (
        <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] px-3 py-2 text-xs font-semibold text-[#103E32]">
          {addedToast}
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between text-[11px] text-[#68746D]">
        <span>
          Showing <strong className="text-[#17231D]">{filtered.length}</strong> sample products
        </span>
        {(query || category !== 'all' || brandFilter !== 'all' || deliveryFilter !== 'all') && (
          <button onClick={resetFilters} className="text-[#103E32] font-semibold hover:underline">
            Reset
          </button>
        )}
      </div>

      {/* 2-Column Quick-Commerce Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-8 text-center space-y-3">
          <Filter className="w-7 h-7 text-[#68746D] mx-auto" />
          <h3 className="font-editorial text-xl text-[#17231D]">No matching products</h3>
          <button
            onClick={resetFilters}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#103E32] text-white text-xs font-semibold"
          >
            Show all {PRODUCTS.length} products
          </button>
        </div>
      ) : (
        <div
          className={
            isDesktopFullView
              ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5'
              : 'grid grid-cols-2 gap-2.5'
          }
        >
          {filtered.map(({ product, bestDisplay, savingsVsUsual, merchantCount }) => {
            const listing = bestDisplay!.listing;
            return (
              <div
                key={product.id}
                className="bg-white border border-[#E2E6DF] rounded-2xl p-2.5 flex flex-col justify-between gap-2 hover:border-[#103E32]/40 transition-colors"
              >
                <div
                  onClick={() => navigate(`/product/${product.id}`)}
                  className="cursor-pointer space-y-1.5"
                >
                  <div className="relative">
                    {savingsVsUsual > 0 && (
                      <span className="inline-block mb-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#006B45] text-white tabular-nums">
                        Save {formatINR(savingsVsUsual)}
                      </span>
                    )}
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      category={product.category}
                      className="w-full h-24 sm:h-28"
                    />
                  </div>

                  <div>
                    <h2 className="text-xs font-semibold text-[#17231D] leading-snug line-clamp-2 min-h-[32px]">
                      {product.name}
                    </h2>
                    <div className="text-[10px] text-[#68746D] mt-0.5 truncate">
                      {product.packSize} •{' '}
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5 inline" />
                        {listing.etaLabel.replace('Tomorrow ', 'Tmrw ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-[#E2E6DF] flex items-center justify-between gap-1">
                  <div className="tabular-nums">
                    <div className="text-sm font-bold text-[#17231D]">
                      {formatINR(listing.listedPrice)}
                    </div>
                    <div className="text-[10px] text-[#68746D]">{merchantCount} apps</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (product.category === 'electronics') {
                        navigate(`/product/${product.id}`);
                        return;
                      }
                      addToBasket({
                        id: `basket-${product.id}`,
                        productId: product.id,
                        name: product.name,
                        brand: product.brand,
                        packSize: product.packSize,
                        unitAmount: product.unitAmount,
                        unitLabel: product.unitLabel,
                        image: product.image,
                        quantity: 1,
                        usualUnitPrice: product.usualPrice,
                        isEssential: false,
                        allowSubstitution: true,
                      });
                      setAddedToast(`Added ${product.name}`);
                      setTimeout(() => setAddedToast(null), 2000);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#103E32] text-white text-[11px] font-semibold inline-flex items-center gap-0.5 hover:bg-[#082D23]"
                  >
                    {product.category === 'electronics' ? (
                      'View'
                    ) : (
                      <>
                        Add <Plus className="w-3 h-3" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Smart Basket Bar (Never overlaps product cards or bottom navigation) */}
      {basketCount > 0 && (
        <div
          className={
            isActualMobileDevice
              ? 'fixed bottom-[76px] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[398px] z-20'
              : 'sticky bottom-2 z-20 pt-1'
          }
        >
          <button
            type="button"
            onClick={() => navigate('/essentials')}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#103E32] text-white shadow-lg flex items-center justify-between gap-2 text-xs font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#91EFBC]" />
              <span>
                Smart Basket • {basketCount} items ({formatINR(basketTotal)})
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#91EFBC]">
              Optimise <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      )}

      {/* Filter & Sort Bottom Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & sort products"
        subtitle="Compare exact pack sizes across 6 platforms"
      >
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'effective_price' | 'fastest' | 'savings')
              }
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-medium"
            >
              <option value="effective_price">Lowest effective price</option>
              <option value="fastest">Fastest delivery</option>
              <option value="savings">Highest savings vs usual</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Brand</span>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-medium"
            >
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b === 'all' ? 'All brands' : b}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Delivery speed</span>
            <select
              value={deliveryFilter}
              onChange={(e) =>
                setDeliveryFilter(e.target.value as 'all' | '20m' | 'same_day' | 'tomorrow')
              }
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-medium"
            >
              <option value="all">Any delivery speed</option>
              <option value="20m">Under 20 mins</option>
              <option value="same_day">Same day</option>
              <option value="tomorrow">Scheduled / Tomorrow</option>
            </select>
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-semibold text-[#68746D]">
              <span>Max listed price</span>
              <span className="text-[#103E32] tabular-nums">{formatINR(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={100}
              max={2500}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#103E32] mt-2"
            />
          </label>

          <label className="flex items-center gap-2.5 text-sm font-medium text-[#17231D] min-h-[44px]">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#103E32] w-4 h-4"
            />
            Show in-stock listings only
          </label>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setFilterSheetOpen(false);
              }}
              className="min-h-[44px] rounded-xl bg-white border border-[#E2E6DF] text-xs font-semibold text-[#17231D]"
            >
              Reset all
            </button>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="min-h-[44px] rounded-xl bg-[#103E32] text-white text-xs font-semibold"
            >
              Apply filters
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
