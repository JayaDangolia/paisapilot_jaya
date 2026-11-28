import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR, formatTimeAgo } from '../utils/format';

export const InsightsPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, realisedSavingsThisMonth } = useApp();

  const metrics = useMemo(() => {
    const events = state.analytics;
    const comparisons = events.filter((e) => e.name === 'comparison_viewed').length;
    const optimisations = events.filter((e) => e.name === 'basket_optimised').length;
    const checkoutsStarted = events.filter((e) => e.name === 'checkout_started').length;
    const ordersConfirmed = events.filter((e) => e.name === 'demo_order_confirmed').length;

    const optimisationRate =
      comparisons > 0 ? Math.min(100, Math.round((optimisations / comparisons) * 100)) : 0;
    const checkoutConversion =
      checkoutsStarted > 0
        ? Math.min(100, Math.round((ordersConfirmed / checkoutsStarted) * 100))
        : 0;

    const confirmedOrders = state.transactions.filter(
      (t) => t.status === 'confirmed' && t.orderId
    );
    const totalOrderSavings = confirmedOrders.reduce(
      (s, t) =>
        s +
        t.priceComparisonSavings +
        t.bulkSavings +
        t.instantDiscount +
        t.deliverySavings +
        (t.cashbackReceived ? t.expectedCashback : 0),
      0
    );
    const avgSavingsPerOrder =
      confirmedOrders.length > 0
        ? Math.round(totalOrderSavings / confirmedOrders.length)
        : 0;

    return {
      comparisons,
      optimisations,
      checkoutsStarted,
      ordersConfirmed,
      optimisationRate,
      checkoutConversion,
      avgSavingsPerOrder,
    };
  }, [state.analytics, state.transactions]);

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
          <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32]">Product analytics</h1>
          <p className="text-[11px] text-[#68746D]">Locally generated demo session telemetry</p>
        </div>
      </header>

      <section className="rounded-2xl bg-[#103E32] text-white p-4 sm:p-5 space-y-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#91EFBC]">
          North Star Metric
        </span>
        <h2 className="font-editorial text-xl">
          Monthly recorded net savings per active purchasing user
        </h2>
        <div className="pt-2 flex items-baseline justify-between border-t border-white/15">
          <span className="text-xs text-[#C7D7CE]">Current demo cycle</span>
          <span className="text-2xl font-bold text-[#91EFBC] tabular-nums">
            {formatINR(realisedSavingsThisMonth)}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-3.5">
          <div className="text-[11px] text-[#68746D]">Comparisons viewed</div>
          <div className="text-xl font-bold text-[#17231D] tabular-nums mt-0.5">
            {metrics.comparisons}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-3.5">
          <div className="text-[11px] text-[#68746D]">Optimisation rate</div>
          <div className="text-xl font-bold text-[#103E32] tabular-nums mt-0.5">
            {metrics.optimisationRate}%
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-3.5">
          <div className="text-[11px] text-[#68746D]">Checkout conversion</div>
          <div className="text-xl font-bold text-[#103E32] tabular-nums mt-0.5">
            {metrics.checkoutConversion}%
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-2xl p-3.5">
          <div className="text-[11px] text-[#68746D]">Avg savings / order</div>
          <div className="text-xl font-bold text-[#103E32] tabular-nums mt-0.5">
            {formatINR(metrics.avgSavingsPerOrder)}
          </div>
        </div>
      </div>

      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#17231D]">Local event log</h3>
          <span className="text-[10px] text-[#68746D] flex items-center gap-1">
            <Info className="w-3 h-3" /> LocalStorage
          </span>
        </div>
        <div className="divide-y divide-[#E2E6DF]">
          {state.analytics.slice(0, 12).map((evt) => (
            <div key={evt.id} className="py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold text-[#103E32]">
                  {evt.name}
                </span>
                {evt.meta && (
                  <span className="ml-1.5 text-[11px] text-[#68746D]">
                    {Object.entries(evt.meta)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' • ')}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[#68746D] shrink-0">
                {formatTimeAgo(evt.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
