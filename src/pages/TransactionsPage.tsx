import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MERCHANT_LIST, PAYMENT_METHODS } from '../data/merchants';
import { formatDateShort, formatINR } from '../utils/format';

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, cancelDemoOrder, markCashbackReceived } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [merchantFilter, setMerchantFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');

  const months = useMemo(() => {
    const set = new Set(state.transactions.map((t) => t.date.slice(0, 7)));
    return ['all', ...Array.from(set)];
  }, [state.transactions]);

  const filtered = useMemo(() => {
    return state.transactions.filter((t) => {
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
      if (merchantFilter !== 'all' && t.merchantId !== merchantFilter) return false;
      if (paymentFilter !== 'all' && t.paymentMethodId !== paymentFilter) return false;
      if (monthFilter !== 'all' && !t.date.startsWith(monthFilter)) return false;
      return true;
    });
  }, [state.transactions, categoryFilter, merchantFilter, paymentFilter, monthFilter]);

  const confirmedFiltered = filtered.filter((t) => t.status === 'confirmed');
  const breakdown = useMemo(() => {
    const price = confirmedFiltered.reduce((s, t) => s + t.priceComparisonSavings, 0);
    const bulk = confirmedFiltered.reduce((s, t) => s + t.bulkSavings, 0);
    const instant = confirmedFiltered.reduce((s, t) => s + t.instantDiscount, 0);
    const delivery = confirmedFiltered.reduce((s, t) => s + t.deliverySavings, 0);
    const cashbackConfirmed = confirmedFiltered.reduce(
      (s, t) => s + (t.cashbackReceived ? t.expectedCashback : 0),
      0
    );
    const cashbackPending = confirmedFiltered.reduce(
      (s, t) => s + (!t.cashbackReceived ? t.expectedCashback : 0),
      0
    );
    return {
      price,
      bulk,
      instant,
      delivery,
      cashbackConfirmed,
      cashbackPending,
      totalRealised: price + bulk + instant + delivery + cashbackConfirmed,
    };
  }, [confirmedFiltered]);

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D]"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32]">
            Savings & order history
          </h1>
          <p className="text-[11px] text-[#68746D]">
            Reconciled across all cycles • Cashback counts once received
          </p>
        </div>
      </header>

      {/* Savings Breakdown Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div className="bg-[#103E32] text-white rounded-xl p-3">
          <div className="text-[10px] text-[#C7D7CE]">Total realised</div>
          <div className="text-lg font-bold text-[#91EFBC] tabular-nums">
            {formatINR(breakdown.totalRealised)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-3">
          <div className="text-[10px] text-[#68746D]">Price comparison</div>
          <div className="text-base font-bold text-[#17231D] tabular-nums">
            {formatINR(breakdown.price)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-3">
          <div className="text-[10px] text-[#68746D]">Instant card off</div>
          <div className="text-base font-bold text-[#103E32] tabular-nums">
            {formatINR(breakdown.instant)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-3">
          <div className="text-[10px] text-[#68746D]">Delivery saved</div>
          <div className="text-base font-bold text-[#17231D] tabular-nums">
            {formatINR(breakdown.delivery)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-3">
          <div className="text-[10px] text-[#68746D]">Bulk pack savings</div>
          <div className="text-base font-bold text-[#17231D] tabular-nums">
            {formatINR(breakdown.bulk)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-3">
          <div className="text-[10px] text-[#68746D]">Cashback pending</div>
          <div className="text-base font-bold text-[#68746D] tabular-nums">
            {formatINR(breakdown.cashbackPending)}
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-3 grid grid-cols-2 gap-2">
        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 text-xs font-medium"
        >
          {months.map((m) => (
            <option key={m} value={m}>
              {m === 'all' ? 'All months' : m}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 text-xs font-medium"
        >
          <option value="all">All categories</option>
          {state.budgets.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={merchantFilter}
          onChange={(e) => setMerchantFilter(e.target.value)}
          className="min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 text-xs font-medium"
        >
          <option value="all">All merchants</option>
          {MERCHANT_LIST.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="min-h-[40px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-2.5 text-xs font-medium"
        >
          <option value="all">All methods</option>
          {PAYMENT_METHODS.map((pm) => (
            <option key={pm.id} value={pm.id}>
              {pm.shortName}
            </option>
          ))}
        </select>
      </section>

      {/* Transaction List */}
      <section className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E6DF] rounded-2xl p-8 text-center text-xs text-[#68746D]">
            No transactions match the selected filters.
          </div>
        ) : (
          filtered.map((tx) => {
            const directSaved =
              tx.priceComparisonSavings +
              tx.bulkSavings +
              tx.instantDiscount +
              tx.deliverySavings +
              (tx.cashbackReceived ? tx.expectedCashback : 0);

            return (
              <div
                key={tx.id}
                className={`bg-white border border-[#E2E6DF] rounded-2xl p-3.5 space-y-2 ${
                  tx.status === 'cancelled' ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-semibold text-[#17231D]">
                        {tx.title}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          tx.status === 'confirmed'
                            ? 'bg-[#E6EFE3] text-[#103E32]'
                            : 'bg-[#FFF2EE] text-[#B93822]'
                        }`}
                      >
                        {tx.status === 'confirmed' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#68746D]">
                      {tx.merchantName} • {formatDateShort(tx.date)} • {tx.paymentMethodName}
                      {tx.orderId ? ` • ${tx.orderId}` : ''}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-bold text-[#17231D]">
                      {formatINR(tx.amountPaid)}
                    </div>
                    {tx.status === 'confirmed' && directSaved > 0 && (
                      <div className="text-[11px] font-semibold text-[#103E32]">
                        Saved {formatINR(directSaved)}
                      </div>
                    )}
                  </div>
                </div>

                {(tx.expectedCashback > 0 || (tx.status === 'confirmed' && tx.orderId)) && (
                  <div className="pt-2 border-t border-[#E2E6DF] flex flex-wrap items-center justify-between gap-2">
                    {tx.expectedCashback > 0 ? (
                      <span className="text-[11px] text-[#68746D]">
                        {tx.cashbackReceived
                          ? `₹${tx.expectedCashback} cashback credited`
                          : `₹${tx.expectedCashback} cashback pending`}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#68746D]">{tx.itemsSummary}</span>
                    )}

                    <div className="flex items-center gap-2">
                      {tx.status === 'confirmed' &&
                        tx.expectedCashback > 0 &&
                        !tx.cashbackReceived && (
                          <button
                            onClick={() => markCashbackReceived(tx.id)}
                            className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E6EFE3] text-[#103E32] text-[11px] font-semibold"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> Mark received
                          </button>
                        )}
                      {tx.status === 'confirmed' && tx.orderId && (
                        <button
                          onClick={() => cancelDemoOrder(tx.id)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF2EE] text-[#B93822] text-[11px] font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};
