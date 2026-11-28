import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, ExternalLink, LayoutGrid, ShieldCheck } from 'lucide-react';

const PAGE_1_SECTIONS = [
  {
    title: '1. Problem Statement',
    body: 'Urban Indian consumers track budgets post-facto (after money is spent) and treat recurring monthly groceries as fixed unavoidable expenses. Meanwhile, quick-commerce convenience fees, split-cart delivery minimums, pack-size mismatches, and suboptimal card choices quietly erode ₹800–₹2,000+ of household cashflow every month.',
  },
  {
    title: '2. Target Customer & Core Insight',
    body: 'Young salaried professionals (₹35k–₹1.2L/month), students managing monthly allowances, and cost-conscious urban households shopping across BigBasket, Blinkit, Zepto, Instamart, Amazon Fresh, and Flipkart. PaisaPilot anchors financial discipline across every moment of spend: before (budget guardrail + basket comparison), during (card ranking + Scan & Pay preview), and after (converting realised savings into long-term wealth).',
  },
  {
    title: '3. Core Product Hypothesis',
    body: 'Connecting forward-looking category budgets directly to pre-purchase basket & payment optimisation converts invisible shopping friction into recorded rupee savings at checkout—and builds a repeatable bridge into Protected Savings goals.',
  },
  {
    title: '4. Why Groceries Are the Initial Wedge',
    body: 'Groceries and household essentials are high-frequency (monthly/biweekly), predictable (repeating SKUs), price-transparent (identical brand/pack sizes across 6 platforms), and emotionally neutral—ideal for habitual optimisation.',
  },
  {
    title: '5. Competitive Differentiation',
    body: 'Backward-looking expense trackers ignore pre-purchase price deltas; quick-commerce apps optimise for impulse speed; coupon sites ignore delivery thresholds and category budgets. PaisaPilot combines live daily allowances after planned essentials reserves (₹4,750/day), total landed basket math across 4 strategies (reducing a sample ₹5,000 basket to ₹4,350), instant-first card ranking (₹4,200 checkout), and Scan & Pay QR budget guardrails in one flow.',
  },
];

const PAGE_2_SECTIONS = [
  {
    title: '6. Proposed Revenue Model (Explicit Business Assumptions)',
    body: '• Merchant affiliate commissions on referred baskets (assumed 1.5%–3.5% blended).\n• PaisaPilot Plus subscription (assumed ₹99/month for automated price alerts and household envelopes, targeted only when verified user savings exceed 8× fee).\n• Co-brand card distribution & sponsored card partnerships aligned to spend mix.\n• Future B2B financial wellness optimisation APIs.',
  },
  {
    title: '7. Architecture & Double-Counting Prevention',
    body: 'Built as a single reactive ledger: monthly category budgets, basket checkout drafts, demo orders, Scan & Pay payments, and savings goal sweeps all compute deterministically. Realised order savings are tracked separately in allocatableSavings so sweeping them into goals never inflates monthly income or savings totals.',
  },
  {
    title: '8. Regulatory & Technical Considerations',
    body: 'Production rollout requires RBI Account Aggregator (AA) integration for consent-based bank feeds, ONDC or authorised merchant partner APIs (no unauthorised scraping), tokenised card metadata only (never storing PAN/CVV/PINs), and SEBI RIA/ARN compliance prior to regulated investment execution.',
  },
  {
    title: '9. Phased MVP & Scale Roadmap',
    body: 'Phase 1 (Live Prototype): Safe-to-spend budget engine, Monthly Essentials Optimiser across 4 strategies, Same-pack comparison, Scan & Pay guardrail, Card ranking, and Wealth goal simulator. Phases 2–4 expand into Wait & Save monitors, shared household baskets, travel/bills, RBI AA sync, and automated mutual fund sweeps.',
  },
  {
    title: '10. Success Metrics & North Star',
    body: 'North Star Metric: Monthly recorded net savings per active purchasing user.\nSupporting Metrics: Basket optimisation rate, Checkout conversion rate, Average savings per order (₹), UPI Scan & Pay guardrail adoption, and % of realised savings transferred into Protected Savings goals.',
  },
];

export const AboutProductPage: React.FC = () => {
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState<1 | 2>(1);
  const sections = activePage === 1 ? PAGE_1_SECTIONS : PAGE_2_SECTIONS;

  return (
    <div className="space-y-4">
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
              Detailed Product Case Study
            </h1>
            <p className="text-[11px] text-[#68746D] truncate">
              In-App Architecture, Mechanics &amp; Research Notes
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate('/showcase')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <LayoutGrid className="w-3.5 h-3.5" /> Showcase
        </button>
      </header>

      <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] px-3.5 py-3 text-xs text-[#103E32] flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Transparency note:</strong> Merchant feeds, card offer rules, and revenue streams are simulated product assumptions. No live partnerships, user interviews, or traction are fabricated.
        </span>
      </div>

      {/* Primary Two-Page PDF Controls */}
      <div className="grid grid-cols-2 gap-2">
        <a
          href="/PaisaPilot-Case-Study.pdf"
          download="PaisaPilot-Case-Study.pdf"
          className="min-h-[44px] px-3 rounded-xl bg-[#103E32] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#082D23] transition-colors"
        >
          <Download className="w-4 h-4 text-[#91EFBC]" />
          Download 2-Page PDF
        </a>
        <a
          href="/PaisaPilot-Case-Study.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-3 rounded-xl bg-white border border-[#E2E6DF] text-[#103E32] text-xs font-semibold flex items-center justify-center gap-1.5 hover:border-[#103E32]/40 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          Open Full PDF
        </a>
      </div>

      {/* Page Switcher (Two-Page Case Study) */}
      <div className="grid grid-cols-2 bg-white border border-[#E2E6DF] rounded-xl p-1 gap-1">
        <button
          type="button"
          onClick={() => setActivePage(1)}
          className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
            activePage === 1
              ? 'bg-[#103E32] text-white'
              : 'text-[#68746D] hover:text-[#17231D]'
          }`}
        >
          Page 1 • Strategy &amp; Wedge
        </button>
        <button
          type="button"
          onClick={() => setActivePage(2)}
          className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
            activePage === 2
              ? 'bg-[#103E32] text-white'
              : 'text-[#68746D] hover:text-[#17231D]'
          }`}
        >
          Page 2 • Economics &amp; Scale
        </button>
      </div>

      {/* Sections */}
      {sections.map((sec) => (
        <section
          key={sec.title}
          className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-1.5"
        >
          <h2 className="font-editorial text-lg text-[#103E32]">{sec.title}</h2>
          <p className="text-xs text-[#17231D] leading-relaxed whitespace-pre-line">{sec.body}</p>
        </section>
      ))}
    </div>
  );
};
