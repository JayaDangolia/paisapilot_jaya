import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  PieChart,
  QrCode,
  RotateCcw,
  ShoppingBasket,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BottomSheet } from './BottomSheet';

interface GuidedDemoSheetProps {
  open: boolean;
  onClose: () => void;
}

export const GuidedDemoSheet: React.FC<GuidedDemoSheetProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { resetDemoData, setDesktopDisplayMode, desktopDisplayMode, isActualMobileDevice } = useApp();
  const [resetDone, setResetDone] = useState(false);

  const goTo = (path: string) => {
    onClose();
    if (isActualMobileDevice && desktopDisplayMode === 'showcase') {
      setDesktopDisplayMode('mobile_full');
    }
    navigate(path);
  };

  const handleReturnToLanding = () => {
    onClose();
    setDesktopDisplayMode('showcase');
    navigate('/');
  };

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
    onClose();
    navigate('/');
  };

  const steps = [
    {
      badge: 'Journey A • Step 1',
      title: 'Check Budget & Daily Allowance',
      desc: 'View ₹18,450 available balance and ₹4,750/day allowance after reserving ₹4,200 for planned monthly essentials.',
      route: '/budget',
      cta: 'Open Budget',
      icon: PieChart,
    },
    {
      badge: 'Journey A • Step 2',
      title: 'Optimise 7-Item Monthly Essentials',
      desc: 'Compare 4 basket strategies across 6 apps: cut a ₹5,000 basket to ₹4,350, then ₹4,200 with HDFC instant discount.',
      route: '/essentials',
      cta: 'Optimise Basket',
      icon: ShoppingBasket,
    },
    {
      badge: 'Journey A • Step 3',
      title: 'Unified Checkout & Realised Savings',
      desc: 'Preview Grocery budget impact (₹5,000 → ₹800 left) and confirm the simulated order without card credentials.',
      route: '/checkout',
      cta: 'Review Checkout',
      icon: CheckCircle2,
    },
    {
      badge: 'Journey A • Step 4',
      title: 'Sweep Savings into Wealth Goals',
      desc: 'Allocate recorded demo savings to the Emergency Fund goal without double-counting monthly totals.',
      route: '/wealth',
      cta: 'Open Wealth',
      icon: TrendingUp,
    },
    {
      badge: 'Journey B • Instant Guardrail',
      title: 'Budget-Aware UPI Scan & Pay',
      desc: 'Test scanning a merchant QR (₹450 at Sharma General Store) and see category balance update before paying.',
      route: '/scan',
      cta: 'Launch Scan & Pay',
      icon: QrCode,
    },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Guided Product Demo"
      subtitle="Walk through PaisaPilot's Plan → Compare → Pay → Save → Grow flow"
    >
      <div className="space-y-2.5">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.title}
              type="button"
              onClick={() => goTo(step.route)}
              className="w-full text-left bg-white border border-[#E2E6DF] rounded-2xl p-3.5 hover:border-[#103E32]/50 transition-colors flex items-start gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#006B45]">
                  {step.badge}
                </span>
                <div className="text-sm font-semibold text-[#17231D] leading-snug">
                  {step.title}
                </div>
                <p className="text-xs text-[#68746D] leading-relaxed">{step.desc}</p>
                <div className="pt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#103E32]">
                  <span>{step.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          );
        })}

        <div className="pt-1 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => goTo('/deck')}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#d7e6d3] transition-colors"
          >
            <FileText className="w-4 h-4" />
            Strategy Deck (PDF)
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FFF0E8] border border-[#F6D3C9] text-[#B93822] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#ffe4d6] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            {resetDone ? 'Demo Reset!' : 'Reset Demo'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => goTo('/case-study')}
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white border border-[#E2E6DF] text-[#103E32] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#103E32]/40 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#006B45]" />
            <span className="truncate">Detailed Case Study</span>
          </button>
          <button
            type="button"
            onClick={handleReturnToLanding}
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white border border-[#E2E6DF] text-[#103E32] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#103E32]/40 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5 rotate-180 text-[#006B45]" />
            <span className="truncate">Landing Page</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
