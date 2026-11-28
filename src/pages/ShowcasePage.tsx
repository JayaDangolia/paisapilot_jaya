import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Wordmark } from '../components/Wordmark';

const SCREENSHOT_ITEMS = [
  { file: '/screenshots/01-home.png', title: 'Home Dashboard' },
  { file: '/screenshots/02-essentials.png', title: 'Monthly Essentials' },
  { file: '/screenshots/03-compare.png', title: 'Product Comparison' },
  { file: '/screenshots/04-offers.png', title: 'Payment Offers' },
  { file: '/screenshots/05-checkout.png', title: 'Online Checkout' },
  { file: '/screenshots/06-scan-pay.png', title: 'QR Scanner' },
  { file: '/screenshots/07-payment-preview.png', title: 'Payment Preview' },
  { file: '/screenshots/08-payment-success.png', title: 'Payment Success' },
  { file: '/screenshots/09-budget.png', title: 'Budget Manager' },
  { file: '/screenshots/10-wealth.png', title: 'Wealth & Projections' },
  { file: '/screenshots/11-profile.png', title: 'Profile & Settings' },
];

export const ShowcasePage: React.FC = () => {
  const navigate = useNavigate();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="min-h-[100dvh] bg-[#F8F6F0] text-[#17231D]">
      {/* Top Bar */}
      <header className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
        <button onClick={() => navigate('/')} className="text-left">
          <Wordmark size="md" />
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/case-study')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E2E6DF] text-xs font-semibold text-[#17231D] hover:border-[#103E32]"
          >
            Case Study
          </button>
          <button
            onClick={() => navigate('/')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#103E32] text-white text-xs font-semibold hover:bg-[#082D23] inline-flex items-center gap-1.5"
          >
            Open App <ArrowRight className="w-3.5 h-3.5 text-[#91EFBC]" />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
        {/* Hero Section */}
        <section className="rounded-3xl bg-[#103E32] text-[#F8F6F0] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-lg bg-white/10 text-[#91EFBC]">
              <Smartphone className="w-3.5 h-3.5" />
              Consumer Fintech Prototype • Demo Accessible Without Login
            </span>

            <h1 className="font-editorial text-3xl sm:text-5xl text-white leading-tight">
              Plan. Compare. Purchase. Save. Grow.
            </h1>

            <p className="text-sm sm:text-base text-[#C7D7CE] leading-relaxed max-w-2xl">
              PaisaPilot is a budget-aware purchase optimisation platform for Indian consumers. It connects monthly category budgets directly to pre-purchase cross-platform price comparison, card offer ranking, and long-term wealth simulation.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => navigate('/')}
                className="min-h-[46px] px-5 py-3 rounded-xl bg-[#91EFBC] text-[#082D23] text-sm font-bold hover:bg-[#a6f4ca] transition-colors inline-flex items-center gap-2"
              >
                Explore Working Prototype
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigate('/case-study')}
                className="min-h-[46px] px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/15 transition-colors inline-flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                Read Product Case Study
              </button>

              <a
                href="/PaisaPilot-Case-Study.pdf"
                download
                className="min-h-[46px] px-5 py-3 rounded-xl bg-white text-[#103E32] text-sm font-semibold hover:bg-[#E6EFE3] transition-colors inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Case Study PDF
              </a>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white/10 border border-white/15 rounded-2xl p-5 space-y-3 text-xs">
            <div className="text-[#91EFBC] font-semibold uppercase tracking-wider text-[10px]">
              Core Demo Journey
            </div>
            <ul className="space-y-2 text-[#E6EFE3]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#91EFBC] shrink-0 mt-0.5" />
                <span>₹60,000 budget split with protected savings ring-fenced</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#91EFBC] shrink-0 mt-0.5" />
                <span>7-item essentials basket reduced ₹5,000 → ₹4,350 across 6 apps</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#91EFBC] shrink-0 mt-0.5" />
                <span>HDFC ₹150 instant offer → ₹4,200 checkout (₹800 saved)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#91EFBC] shrink-0 mt-0.5" />
                <span>Non-double-counted transfer to savings goals & SIP simulator</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Problem & Product Differentiator */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E2E6DF] rounded-2xl p-6 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B93822]">
              The Problem
            </span>
            <h2 className="font-editorial text-2xl text-[#17231D]">
              Recurring essentials leak cash before budgeting even begins
            </h2>
            <p className="text-xs sm:text-sm text-[#68746D] leading-relaxed">
              Consumers treat monthly groceries and household staples as fixed expenses, while quick-commerce handling fees, split-cart delivery minimums, and suboptimal payment cards quietly erode ₹800+ each month. Existing trackers only report money after it leaves.
            </p>
          </div>

          <div className="bg-white border border-[#E2E6DF] rounded-2xl p-6 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#103E32]">
              Product Differentiator
            </span>
            <h2 className="font-editorial text-2xl text-[#17231D]">
              Pre-purchase basket & payment intelligence tied to live budgets
            </h2>
            <p className="text-xs sm:text-sm text-[#68746D] leading-relaxed">
              PaisaPilot computes total landed cart cost (including fees and minimum-order thresholds—proving when splitting carts costs more), ranks instant discounts ahead of deferred cashback, and sweeps recorded demo savings into Protected Savings without double-counting.
            </p>
          </div>
        </section>

        {/* Mobile Screens Gallery */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl text-[#103E32] flex items-center gap-2">
                <Layers className="w-5 h-5" /> Mobile Application Screens
              </h2>
              <p className="text-xs text-[#68746D]">
                Captured directly from the interactive PaisaPilot Mobile App View (390×844)
              </p>
            </div>
            <button
              onClick={() => navigate('/')}
              className="text-xs font-semibold text-[#103E32] hover:underline"
            >
              Try live prototype →
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {SCREENSHOT_ITEMS.map((item) => (
              <div
                key={item.file}
                className="bg-white border border-[#E2E6DF] rounded-2xl p-2.5 space-y-2"
              >
                {!failedImages[item.file] ? (
                  <img
                    src={item.file}
                    alt={item.title}
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [item.file]: true }))
                    }
                    className="w-full rounded-xl border border-[#E2E6DF] object-cover"
                  />
                ) : (
                  <div className="w-full aspect-[9/19] rounded-xl bg-[#E6EFE3] border border-[#E2E6DF] flex items-center justify-center p-3 text-center text-xs font-medium text-[#103E32]">
                    {item.title}
                  </div>
                )}
                <div className="text-xs font-semibold text-[#17231D] text-center">
                  {item.title}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Disclosure */}
        <footer className="bg-white border border-[#E2E6DF] rounded-2xl p-4 text-xs text-[#68746D] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#103E32] shrink-0 mt-0.5" />
          <span>
            This prototype uses simulated sample merchant pricing, card offer rules, and educational financial projections. No real payments, bank aggregation, or securities execution occur.
          </span>
        </footer>
      </main>
    </div>
  );
};
