import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Bot,
  CheckCircle2,
  ChevronRight,
  Compass,
  CreditCard,
  Download,
  FileText,
  History,
  Home,
  LayoutGrid,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBasket,
  Sliders,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PAYMENT_METHODS } from '../data/merchants';
import { formatINR } from '../utils/format';
import { BottomSheet } from '../components/BottomSheet';
import { CopilotDrawer } from '../components/CopilotDrawer';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    canInstallPrompt,
    triggerPwaInstall,
    updateProfile,
    setShowOnboarding,
    setGuidedDemoOpen,
    setDesktopDisplayMode,
    resetDemoData,
    realisedSavingsThisMonth,
    unreadNotificationCount,
  } = useApp();

  const [resetSuccess, setResetSuccess] = useState(false);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setResetSuccess(true);
    setTimeout(() => setResetSuccess(false), 3000);
  };

  const handleInstallApp = async () => {
    if (canInstallPrompt) {
      await triggerPwaInstall();
    } else {
      setInstallSheetOpen(true);
    }
  };

  const menuRows = [
    {
      title: 'Monthly Essentials & saved baskets',
      sub: `${state.basket.length} items • ${state.savedBaskets.length} saved snapshots`,
      icon: ShoppingBasket,
      to: '/essentials',
    },
    {
      title: 'Card & payment offers',
      sub: `${state.profile.ownedPaymentMethodIds.length} of ${PAYMENT_METHODS.length} methods active`,
      icon: CreditCard,
      to: '/offers',
    },
    {
      title: 'Savings & order history',
      sub: 'Filter transactions, cashback & cancel demo orders',
      icon: History,
      to: '/transactions',
    },
    {
      title: 'Notifications',
      sub: unreadNotificationCount > 0 ? `${unreadNotificationCount} unread alerts` : 'All caught up',
      icon: Bell,
      to: '/notifications',
    },
    {
      title: 'Product Strategy Deck (PDF)',
      sub: 'Two-page assignment submission deck & viewer',
      icon: FileText,
      to: '/deck',
    },
    {
      title: 'Detailed Product Case Study',
      sub: 'Problem statement, wedge, revenue model & metrics',
      icon: FileText,
      to: '/case-study',
    },
    {
      title: 'Assignment Showcase Landing',
      sub: 'Presentation page with screenshots & PDF download',
      icon: LayoutGrid,
      to: '/showcase',
    },
    {
      title: 'Product analytics',
      sub: 'Local demo funnel telemetry & North Star Metric',
      icon: BarChart3,
      to: '/insights',
    },
    {
      title: 'Future roadmap',
      sub: 'Flights, trains, tickets, fashion & AA previews',
      icon: Compass,
      to: '/roadmap',
    },
  ];

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#17231D]"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-editorial text-xl text-[#103E32]">Profile</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowOnboarding(true)}
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white border border-[#E2E6DF] text-[#17231D]"
          aria-label="Financial settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      {/* Header Profile Card */}
      <section className="bg-[#103E32] text-[#F8F6F0] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#91EFBC] text-[#082D23] font-editorial text-xl flex items-center justify-center shrink-0">
            {state.profile.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="font-editorial text-xl text-white truncate">{state.profile.name}</h1>
            <p className="text-[11px] text-[#C7D7CE] tabular-nums truncate">
              Income {formatINR(state.profile.monthlyIncome)} • Salary day {state.profile.salaryDate}
            </p>
          </div>
        </div>

        <div className="bg-white/10 rounded-xl px-3 py-2 text-right shrink-0">
          <div className="text-[10px] text-[#C7D7CE]">Saved</div>
          <div className="text-base font-bold text-[#91EFBC] tabular-nums">
            {formatINR(realisedSavingsThisMonth)}
          </div>
        </div>
      </section>

      {resetSuccess && (
        <div className="rounded-xl bg-[#E6EFE3] border border-[#91EFBC] px-3.5 py-2 text-xs font-semibold text-[#103E32] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Demo data restored to clean default state.
        </div>
      )}

      {/* Quick Launch Copilot & Install App */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setCopilotOpen(true)}
          className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#E2E6DF] text-xs font-semibold text-[#103E32] flex items-center justify-center gap-2 hover:border-[#103E32]/40"
        >
          <Bot className="w-4 h-4" /> Ask Copilot
        </button>
        <button
          type="button"
          onClick={handleInstallApp}
          className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#E6EFE3] text-xs font-semibold text-[#103E32] flex items-center justify-center gap-2 hover:bg-[#d7e6d3]"
        >
          <Download className="w-4 h-4" /> Install App
        </button>
      </div>

      {/* Navigation Directory */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl divide-y divide-[#E2E6DF]">
        {menuRows.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.to}
              type="button"
              onClick={() => navigate(row.to)}
              className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8F6F0]/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-[#17231D] truncate">
                    {row.title}
                  </div>
                  <div className="text-[11px] text-[#68746D] truncate">{row.sub}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#68746D] shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Financial Preferences */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <h2 className="font-semibold text-sm text-[#17231D]">Monthly income & cycle</h2>
        <label className="block">
          <span className="text-[11px] text-[#68746D]">Display name</span>
          <input
            type="text"
            value={state.profile.name}
            onChange={(e) => updateProfile({ name: e.target.value })}
            className="mt-1 w-full min-h-[42px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 text-sm font-medium"
          />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] text-[#68746D]">Monthly income (₹)</span>
            <input
              type="number"
              min={1000}
              step={500}
              value={state.profile.monthlyIncome}
              onChange={(e) =>
                updateProfile({ monthlyIncome: Math.max(1000, Number(e.target.value) || 0) })
              }
              className="mt-1 w-full min-h-[42px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-[#68746D]">Salary credit day</span>
            <input
              type="number"
              min={1}
              max={28}
              value={state.profile.salaryDate}
              onChange={(e) =>
                updateProfile({
                  salaryDate: Math.max(1, Math.min(28, Number(e.target.value) || 1)),
                })
              }
              className="mt-1 w-full min-h-[42px] bg-[#F8F6F0] border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
            />
          </label>
        </div>
      </section>

      {/* Demo Controls & Privacy */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-4 space-y-3">
        <div className="flex items-start gap-2 text-xs text-[#68746D]">
          <ShieldCheck className="w-4 h-4 text-[#103E32] shrink-0 mt-0.5" />
          <span>
            State persists locally in your browser. PaisaPilot never asks for card numbers, CVV, or bank credentials.
          </span>
        </div>
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setDesktopDisplayMode('showcase');
              navigate('/');
            }}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-white border border-[#103E32] text-[#103E32] text-xs font-semibold hover:bg-[#E6EFE3]/50 transition-colors"
          >
            <Home className="w-4 h-4" /> Return to Landing Page
          </button>
          <button
            type="button"
            onClick={() => setGuidedDemoOpen(true)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-[#103E32] text-white text-xs font-semibold hover:bg-[#082D23] transition-colors"
          >
            <Compass className="w-4 h-4 text-[#91EFBC]" /> Guided Demo Walkthrough
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold"
            >
              <Sliders className="w-3.5 h-3.5" /> Onboarding
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-[#FFF2EE] text-[#B93822] text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset demo data
            </button>
          </div>
        </div>
      </section>

      {/* PWA Install Instructions Bottom Sheet */}
      <BottomSheet
        open={installSheetOpen}
        onClose={() => setInstallSheetOpen(false)}
        title="Install PaisaPilot App"
        subtitle="Launch PaisaPilot in standalone full-screen mode without a browser address bar"
      >
        <div className="space-y-3 text-xs text-[#17231D]">
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-3.5 space-y-1">
            <div className="font-bold text-[#103E32]">iPhone / Safari (iOS)</div>
            <p className="text-[#68746D]">
              Tap the <strong>Share</strong> icon in Safari’s toolbar, scroll down, and tap{' '}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-3.5 space-y-1">
            <div className="font-bold text-[#103E32]">Android / Chrome</div>
            <p className="text-[#68746D]">
              Tap the browser <strong>⋮ Menu</strong> and select <strong>Install app</strong> or{' '}
              <strong>Add to Home screen</strong>.
            </p>
          </div>
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-3.5 space-y-1">
            <div className="font-bold text-[#103E32]">Desktop Chrome / Edge</div>
            <p className="text-[#68746D]">
              Click the <strong>Install icon</strong> in the right side of the address bar to launch PaisaPilot as a standalone window.
            </p>
          </div>
        </div>
      </BottomSheet>

      <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
    </div>
  );
};
