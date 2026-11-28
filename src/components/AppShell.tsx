import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Bot,
  Compass,
  Download,
  FileText,
  Home,
  Info,
  Maximize2,
  Minimize2,
  Monitor,
  PieChart,
  QrCode,
  RotateCcw,
  Search,
  ShoppingBasket,
  Smartphone,
  TrendingUp,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Wordmark } from './Wordmark';
import { CopilotDrawer } from './CopilotDrawer';
import { OnboardingModal } from './OnboardingModal';
import { GuidedDemoSheet } from './GuidedDemoSheet';
import { BottomSheet } from './BottomSheet';

const LEFT_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/compare', label: 'Compare', icon: Search },
];

const RIGHT_NAV = [
  { to: '/budget', label: 'Budget', icon: PieChart },
  { to: '/wealth', label: 'Wealth', icon: TrendingUp },
];

const DESKTOP_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/compare', label: 'Compare', icon: Search },
  { to: '/essentials', label: 'Essentials', icon: ShoppingBasket },
  { to: '/budget', label: 'Budget', icon: PieChart },
  { to: '/wealth', label: 'Wealth', icon: TrendingUp },
];

const PRIMARY_TAB_PATHS = new Set(['/', '/compare', '/budget', '/wealth']);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    isActualMobileDevice,
    desktopDisplayMode,
    setDesktopDisplayMode,
    isDesktopFullView,
    canInstallPrompt,
    triggerPwaInstall,
    guidedDemoOpen,
    setGuidedDemoOpen,
    resetDemoData,
    unreadNotificationCount,
  } = useApp();
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (desktopDisplayMode === 'showcase') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDesktopDisplayMode('showcase');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desktopDisplayMode, setDesktopDisplayMode]);

  if (location.pathname === '/showcase' || location.pathname === '/deck') {
    return (
      <div className="min-h-[100dvh] bg-[#F8F6F0] text-[#17231D]">
        {children}
        <OnboardingModal />
      </div>
    );
  }

  const showBottomTabBar = PRIMARY_TAB_PATHS.has(location.pathname);

  const initials = state.profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleInstallClick = async () => {
    if (canInstallPrompt) {
      await triggerPwaInstall();
    } else {
      setInstallSheetOpen(true);
    }
  };

  const handleDesktopReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
    navigate('/');
  };

  // =========================================================================
  // ROOT URL (/) ALWAYS INITIALLY SHOWS ASSIGNMENT LANDING PAGE ON ALL DEVICES
  // Desktop (>= 1024px): Two-column landing page + live interactive smartphone
  // Mobile (< 1024px): Single-column landing page -> Full-screen mobile app
  // =========================================================================
  const showLandingPage =
    desktopDisplayMode === 'showcase' && (!isActualMobileDevice || location.pathname === '/');
  const expandedMobile = !isActualMobileDevice && desktopDisplayMode === 'mobile_full';
  const showPhoneFrame = showLandingPage && !isActualMobileDevice;
  const isScanScreen = location.pathname.startsWith('/scan');

  const appScreen = (
    <div
      className={`flex flex-col ${
        isScanScreen && location.pathname === '/scan'
          ? 'bg-[#0F1412] text-white'
          : 'bg-[#F8F6F0] text-[#17231D]'
      } ${
        showPhoneFrame
          ? 'h-full w-full rounded-[40px] overflow-hidden'
          : expandedMobile
          ? 'h-[100dvh] w-full overflow-hidden'
          : 'w-full min-h-[100dvh] overflow-x-clip'
      }`}
    >
      {/* Simulated iPhone Pro Status Bar + Dynamic Island (Desktop showcase ONLY) */}
      {showPhoneFrame && (
        <div
          className={`shrink-0 h-10 px-6 pt-1.5 flex items-center justify-between text-[11px] font-semibold select-none ${
            isScanScreen && location.pathname === '/scan'
              ? 'bg-[#0F1412] text-white'
              : location.pathname === '/'
              ? 'bg-white text-[#17231D]'
              : 'bg-[#F8F6F0] text-[#17231D]'
          }`}
        >
          <span className="tabular-nums tracking-tight w-10">9:41</span>
          {/* Dynamic Island */}
          <div className="w-[104px] h-[25px] bg-[#0B0C0E] rounded-full flex items-center justify-end pr-2.5 shadow-inner">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1C2733] ring-1 ring-[#35485C]/60" />
          </div>
          {/* Signal / Wifi / Battery */}
          <div className="flex items-center gap-1.5 w-12 justify-end">
            <div className="flex items-end gap-[1.5px] h-2.5">
              <span className="w-[2px] h-1 bg-current rounded-full" />
              <span className="w-[2px] h-1.5 bg-current rounded-full" />
              <span className="w-[2px] h-2 bg-current rounded-full" />
              <span className="w-[2px] h-2.5 bg-current rounded-full" />
            </div>
            <Wifi className="w-3 h-3 stroke-[2.2]" />
            <div className="w-[18px] h-[9px] rounded-[2.5px] border border-current p-[1px] flex items-center">
              <span className="w-full h-full bg-current rounded-[1px]" />
            </div>
          </div>
        </div>
      )}

      {/* Mobile Top App Bar on Home */}
      {showBottomTabBar && location.pathname === '/' && (
        <header className="shrink-0 sticky top-0 z-20 flex items-center justify-between gap-1.5 px-3 min-[360px]:px-4 pt-2 pb-2.5 bg-white border-b border-[#E2E6DF] shadow-[0_1px_4px_rgba(16,62,50,0.04)]">
          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            {isActualMobileDevice && (
              <button
                type="button"
                onClick={() => {
                  setDesktopDisplayMode('showcase');
                  navigate('/');
                }}
                aria-label="Return to Landing Page"
                title="Return to Landing Page"
                className="w-7 h-7 min-[360px]:w-8 min-[360px]:h-8 -ml-1 rounded-full bg-[#F8F6F0] border border-[#E2E6DF] text-[#103E32] flex items-center justify-center hover:bg-[#E6EFE3] transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => navigate('/')}
              className="text-left min-h-[38px] flex items-center shrink-0"
            >
              <Wordmark size={isActualMobileDevice ? 'sm' : 'md'} />
            </button>
          </div>
          <div className="flex items-center gap-1 min-[360px]:gap-1.5 shrink-0">
            <button
              onClick={() => setGuidedDemoOpen(true)}
              className="h-7 min-[360px]:h-9 px-1.5 min-[360px]:px-2.5 rounded-full bg-[#E6EFE3] border border-[#103E32]/20 text-[#103E32] flex items-center justify-center gap-1 text-[11px] font-semibold hover:bg-[#d7e6d3] transition-colors"
              aria-label="Open Guided Demo"
              title="Guided Demo"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden min-[375px]:inline">Demo</span>
            </button>
            <button
              onClick={() => setCopilotOpen(true)}
              className="w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full bg-[#F8F6F0] border border-[#E2E6DF] text-[#103E32] flex items-center justify-center hover:border-[#103E32]/40 transition-colors"
              aria-label="Open Financial Copilot"
              title="Financial Copilot"
            >
              <Bot className="w-3.5 h-3.5 min-[360px]:w-4 min-[360px]:h-4" />
            </button>
            <button
              onClick={() => navigate('/notifications')}
              className="relative w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full bg-[#F8F6F0] border border-[#E2E6DF] text-[#17231D] flex items-center justify-center hover:border-[#103E32]/40 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-3.5 h-3.5 min-[360px]:w-4 min-[360px]:h-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-1 right-1 min-[360px]:top-1.5 min-[360px]:right-1.5 w-2 h-2 rounded-full bg-[#FF785E]" />
              )}
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full bg-[#E6EFE3] border border-[#103E32]/20 flex items-center justify-center text-[#103E32] font-bold text-[11px] min-[360px]:text-xs"
              aria-label="Profile"
            >
              {initials}
            </button>
          </div>
        </header>
      )}

      {/* Scrollable Inner Content */}
      <main
        className={`flex-1 min-w-0 w-full overflow-y-auto overflow-x-hidden no-scrollbar ${
          location.pathname === '/scan' ? '' : 'px-4 pt-2'
        } ${
          showBottomTabBar
            ? showPhoneFrame || (expandedMobile && !isActualMobileDevice)
              ? 'pb-6'
              : 'pb-28'
            : location.pathname === '/scan'
            ? ''
            : 'pb-10'
        }`}
      >
        {children}
      </main>

      {/* Native 5-Tab Bottom Navigation with Elevated Center Scan & Pay */}
      {showBottomTabBar && (
        <nav
          aria-label="Primary navigation"
          className={`${
            showPhoneFrame || (expandedMobile && !isActualMobileDevice)
              ? 'shrink-0'
              : 'fixed bottom-0 inset-x-0 z-30 safe-bottom'
          } bg-white border-t border-[#E2E6DF]`}
        >
          <div className="grid grid-cols-5 items-end max-w-[430px] mx-auto px-1 pb-1.5 pt-1">
            {LEFT_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] transition-colors ${
                    active ? 'text-[#103E32] font-semibold' : 'text-[#68746D] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] ${
                      active ? 'stroke-[2.25]' : 'stroke-[1.75]'
                    }`}
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            {/* Center Elevated Circular Emerald Scan & Pay Button */}
            <div className="flex flex-col items-center justify-end pb-0.5">
              <button
                type="button"
                onClick={() => navigate('/scan')}
                aria-label="Scan & Pay"
                className="-mt-6 w-12 h-12 rounded-full bg-[#006B45] hover:bg-[#103E32] active:scale-95 text-white shadow-[0_8px_18px_-4px_rgba(0,107,69,0.55)] ring-4 ring-[#F8F6F0] flex items-center justify-center transition-all"
              >
                <QrCode className="w-5 h-5 stroke-[2.1]" />
              </button>
              <span className="text-[10px] font-semibold text-[#006B45] mt-1 leading-none">
                Scan & Pay
              </span>
            </div>

            {RIGHT_NAV.map((item) => {
              const Icon = item.icon;
              const active = location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] transition-colors ${
                    active ? 'text-[#103E32] font-semibold' : 'text-[#68746D] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] ${
                      active ? 'stroke-[2.25]' : 'stroke-[1.75]'
                    }`}
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}

      {/* Home Indicator Bar (Desktop showcase phone frame ONLY) */}
      {showPhoneFrame && (
        <div
          className={`shrink-0 h-5 flex items-center justify-center ${
            isScanScreen && location.pathname === '/scan'
              ? 'bg-[#0F1412]'
              : showBottomTabBar
              ? 'bg-white'
              : 'bg-[#F8F6F0]'
          }`}
        >
          <span
            className={`w-28 h-1 rounded-full ${
              isScanScreen && location.pathname === '/scan'
                ? 'bg-white/30'
                : 'bg-[#17231D]/20'
            }`}
          />
        </div>
      )}
    </div>
  );

  if (showLandingPage) {
    return (
      <div className="relative min-h-[100dvh] lg:h-[100dvh] bg-[#F5F1E7] flex items-center justify-center px-4 sm:px-6 xl:px-10 py-5 lg:py-3 lg:overflow-hidden">
        {/* Soft Decorative Sage Curves matching Reference */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="pointer-events-none select-none fixed inset-0 w-full h-full opacity-55"
        >
          <path
            d="M-60,650 C140,680 260,790 290,920 L-60,920 Z"
            fill="#E3EBDF"
          />
          <path
            d="M1120,-40 C1230,110 1370,150 1480,190 L1480,-40 Z"
            fill="#EAECE3"
          />
          <path
            d="M1190,920 C1250,740 1370,690 1490,670 L1490,920 Z"
            fill="#E3EBDF"
          />
        </svg>

        <div className="relative z-10 w-full max-w-[1140px] mx-auto flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-10 xl:gap-14">
          {/* Submission Assignment Landing Content (Single-column on mobile; Left column on desktop) */}
          <section className="flex flex-col w-full max-w-[490px] space-y-3.5 lg:space-y-3 xl:space-y-3.5">
            {/* Brand Lockup */}
            <div>
              <Wordmark size="lg" />
              <div className="w-9 h-[3px] bg-[#FF785E] mt-2 mb-2 rounded-full" />
              <h1 className="font-editorial text-[28px] xl:text-[34px] text-[#103E32] leading-[1.12] tracking-tight">
                Make every rupee work.
              </h1>
              <p className="text-[10px] xl:text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#68746D] mt-1.5">
                PLAN. COMPARE. PAY. SAVE. GROW.
              </p>
            </div>

            {/* Highlight Copy with Emerald Accent Line */}
            <div className="border-l-[3px] border-[#006B45] pl-3.5 space-y-1 text-[13px] xl:text-[13.5px] leading-snug text-[#17231D]">
              <p className="font-bold text-[#17231D]">
                Know what you can afford, where to buy, and how to pay smarter.
              </p>
              <p className="text-[#17231D]/85">
                PaisaPilot brings monthly budgeting, price comparison across six platforms, payment offers and savings together in one app — helping you{' '}
                <strong className="font-semibold text-[#17231D]">spend less</strong> on everyday essentials and{' '}
                <strong className="font-semibold text-[#17231D]">build long-term wealth</strong>.
              </p>
            </div>

            {/* Author Identity Section with Exact Attached Portrait */}
            <div className="flex items-center gap-3.5 py-0.5">
              <div className="w-14 h-14 xl:w-[60px] xl:h-[60px] rounded-full overflow-hidden border-2 border-[#E2E6DF] bg-[#F2C9BE] shrink-0 shadow-xs">
                <img
                  src="/images/jaya-dangolia.jpg"
                  alt="Jaya Dangolia"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="pl-3.5 border-l border-[#D7DDD4] space-y-0.5 min-w-0">
                <div className="text-sm xl:text-[15px] font-bold text-[#17231D] leading-tight">
                  Jaya Dangolia
                </div>
                <div className="text-[11.5px] xl:text-xs text-[#68746D] leading-snug">
                  2022MS11910 · IIT Delhi
                </div>
                <div className="text-[11.5px] xl:text-xs font-medium text-[#103E32] leading-snug">
                  Product Manager Assignment — Option B
                </div>
              </div>
            </div>

            {/* Primary Assignment Deliverables */}
            <div className="space-y-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setDesktopDisplayMode('mobile_full');
                  navigate('/');
                }}
                className="w-full px-4 py-2.5 xl:py-3 rounded-2xl bg-[#103E32] hover:bg-[#082D23] text-white transition-colors shadow-sm flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4 text-[#91EFBC]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] xl:text-[14.5px] font-bold leading-tight">
                      Explore Working Prototype
                    </div>
                    <div className="text-[11px] text-[#C7D7CE] mt-0.5">
                      Try the interactive application
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#91EFBC] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/deck')}
                className="w-full px-4 py-2.5 xl:py-3 rounded-2xl bg-white hover:bg-[#F8F6F0] border-[1.5px] border-[#103E32] text-[#103E32] transition-colors shadow-2xs flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#E6EFE3] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-[#103E32]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] xl:text-[14.5px] font-bold leading-tight">
                      View Product Case Study
                    </div>
                    <div className="text-[11px] text-[#68746D] mt-0.5">
                      Two-page product strategy deck
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#103E32] shrink-0" />
              </button>

              <div className="pt-0.5">
                <a
                  href="/PaisaPilot-Case-Study.pdf"
                  download="PaisaPilot-Case-Study.pdf"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#103E32] underline underline-offset-4 hover:text-[#082D23] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Case Study PDF</span>
                </a>
              </div>
            </div>

            {/* Secondary Controls Grouped at Bottom */}
            <div className="pt-2.5 border-t border-[#E2E6DF] grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5 space-y-1.5">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#68746D]">
                  CHOOSE YOUR EXPERIENCE
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopDisplayMode('mobile_full');
                      navigate('/');
                    }}
                    className="h-7 px-2 rounded-lg bg-white border border-[#E2E6DF] text-[#17231D] text-[10.5px] font-medium hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3 text-[#006B45]" />
                    <span>Full Mobile View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopDisplayMode('desktop_full');
                      navigate('/');
                    }}
                    className="h-7 px-2 rounded-lg bg-white border border-[#E2E6DF] text-[#17231D] text-[10.5px] font-medium hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1"
                  >
                    <Monitor className="w-3 h-3 text-[#006B45]" />
                    <span>Desktop Full View</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-7 sm:border-l sm:border-[#E2E6DF] sm:pl-3 space-y-1.5">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#68746D]">
                  DEMO CONTROLS
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGuidedDemoOpen(true)}
                    className="h-7 px-2 rounded-lg bg-white border border-[#E2E6DF] text-[#17231D] text-[10.5px] font-medium hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1"
                  >
                    <Compass className="w-3 h-3 text-[#006B45]" />
                    <span>Guided Demo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="h-7 px-2 rounded-lg bg-white border border-[#E2E6DF] text-[#17231D] text-[10.5px] font-medium hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1"
                  >
                    <Download className="w-3 h-3 text-[#006B45]" />
                    <span>Install App</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDesktopReset}
                    className="h-7 px-2 rounded-lg bg-[#FFF0E8] border border-[#F6D3C9] text-[#B93822] text-[10.5px] font-medium hover:bg-[#ffe4d6] transition-colors inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{resetDone ? 'Reset Done' : 'Reset Demo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isActualMobileDevice) {
                        setDesktopDisplayMode('mobile_full');
                      }
                      navigate('/case-study');
                    }}
                    className="h-7 px-2 rounded-lg bg-white border border-[#E2E6DF] text-[#17231D] text-[10.5px] font-medium hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1"
                  >
                    <FileText className="w-3 h-3 text-[#006B45]" />
                    <span>Detailed Product Case Study</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-1 flex items-center gap-1.5 text-[10.5px] text-[#68746D]">
              <Info className="w-3.5 h-3.5 shrink-0 text-[#103E32]/70" />
              <span>
                Open access · No login required · Merchant prices, offers, orders and payments use simulated data.
              </span>
            </div>
          </section>

          {/* Realistic iPhone Pro Smartphone Frame on Desktop (>= 1024px ONLY) */}
          {showPhoneFrame && (
            <div className="hidden lg:flex relative shrink-0 items-center justify-center">
              <span
                aria-hidden="true"
                className="absolute -left-[3px] top-[120px] w-[3px] h-7 rounded-l-sm bg-[#8D9297]"
              />
              <span
                aria-hidden="true"
                className="absolute -left-[3px] top-[168px] w-[3px] h-12 rounded-l-sm bg-[#8D9297]"
              />
              <span
                aria-hidden="true"
                className="absolute -left-[3px] top-[226px] w-[3px] h-12 rounded-l-sm bg-[#8D9297]"
              />
              <span
                aria-hidden="true"
                className="absolute -right-[3px] top-[185px] w-[3px] h-16 rounded-r-sm bg-[#8D9297]"
              />

              <div className="w-[413px] h-[min(856px,calc(100dvh-28px))] rounded-[52px] p-[3px] bg-gradient-to-b from-[#C7CACF] via-[#8E939A] to-[#B0B4BA] shadow-[0_32px_72px_-18px_rgba(8,45,35,0.34)]">
                <div className="w-full h-full rounded-[49px] bg-[#111214] p-[7px] flex flex-col">
                  {appScreen}
                </div>
              </div>
            </div>
          )}
        </div>

        <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
        <GuidedDemoSheet open={guidedDemoOpen} onClose={() => setGuidedDemoOpen(false)} />
        <OnboardingModal />
        <InstallAppSheet open={installSheetOpen} onClose={() => setInstallSheetOpen(false)} />
      </div>
    );
  }

  if (expandedMobile && !isActualMobileDevice) {
    return (
      <div className="min-h-[100dvh] bg-[#F3EFE6] flex justify-center relative">
        <button
          type="button"
          onClick={() => {
            setDesktopDisplayMode('showcase');
            navigate('/');
          }}
          className="fixed top-4 right-4 z-50 h-9 px-3.5 rounded-full bg-white border border-[#E2E6DF] text-[#103E32] text-xs font-semibold shadow-sm hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1.5"
        >
          <Minimize2 className="w-3.5 h-3.5 text-[#006B45]" />
          <span>Return to Landing Page</span>
        </button>
        <div className="w-full max-w-[430px] h-[100dvh] bg-[#F8F6F0] border-x border-[#E2E6DF] shadow-xl overflow-hidden flex flex-col">
          {appScreen}
        </div>
        <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
        <GuidedDemoSheet open={guidedDemoOpen} onClose={() => setGuidedDemoOpen(false)} />
        <OnboardingModal />
        <InstallAppSheet open={installSheetOpen} onClose={() => setInstallSheetOpen(false)} />
      </div>
    );
  }

  if (isDesktopFullView) {
    return (
      <div className="min-h-[100dvh] bg-[#F8F6F0] text-[#17231D] flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#E2E6DF] shadow-[0_1px_4px_rgba(16,62,50,0.04)]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-left flex items-center shrink-0"
            >
              <Wordmark size="md" />
            </button>

            <nav aria-label="Desktop navigation" className="flex items-center gap-1 shrink-0">
              {DESKTOP_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isActive
                          ? 'bg-[#E6EFE3] text-[#103E32]'
                          : 'text-[#68746D] hover:bg-[#F8F6F0] hover:text-[#17231D]'
                      }`
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={() => navigate('/scan')}
                className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isScanScreen
                    ? 'bg-[#103E32] text-white'
                    : 'bg-[#006B45] text-white hover:bg-[#103E32]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Scan & Pay</span>
              </button>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setGuidedDemoOpen(true)}
                className="h-9 px-3 rounded-full bg-[#E6EFE3] border border-[#103E32]/20 text-[#103E32] inline-flex items-center gap-1.5 text-xs font-semibold hover:bg-[#d7e6d3] transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Demo</span>
              </button>
              <button
                type="button"
                onClick={() => setCopilotOpen(true)}
                className="w-9 h-9 rounded-full bg-[#F8F6F0] border border-[#E2E6DF] text-[#103E32] flex items-center justify-center hover:border-[#103E32]/40 transition-colors"
                aria-label="Open Financial Copilot"
                title="Financial Copilot"
              >
                <Bot className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className="relative w-9 h-9 rounded-full bg-[#F8F6F0] border border-[#E2E6DF] text-[#17231D] flex items-center justify-center hover:border-[#103E32]/40 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF785E]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-9 h-9 rounded-full bg-[#E6EFE3] border border-[#103E32]/20 flex items-center justify-center text-[#103E32] font-bold text-xs"
                aria-label="Profile"
              >
                {initials}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDesktopDisplayMode('showcase');
                  navigate('/');
                }}
                className="h-9 px-3 rounded-full bg-white border border-[#E2E6DF] text-[#103E32] text-xs font-semibold hover:border-[#103E32]/40 transition-colors inline-flex items-center gap-1.5"
              >
                <Minimize2 className="w-3.5 h-3.5 text-[#006B45]" />
                <span>Landing Page</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-6">{children}</main>

        <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
        <GuidedDemoSheet open={guidedDemoOpen} onClose={() => setGuidedDemoOpen(false)} />
        <OnboardingModal />
        <InstallAppSheet open={installSheetOpen} onClose={() => setInstallSheetOpen(false)} />
      </div>
    );
  }

  return (
    <>
      {appScreen}
      <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
      <GuidedDemoSheet open={guidedDemoOpen} onClose={() => setGuidedDemoOpen(false)} />
      <OnboardingModal />
      <InstallAppSheet open={installSheetOpen} onClose={() => setInstallSheetOpen(false)} />
    </>
  );
};

const InstallAppSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => (
  <BottomSheet
    open={open}
    onClose={onClose}
    title="Install PaisaPilot App"
    subtitle="Launch PaisaPilot as a standalone PWA without browser chrome"
  >
    <div className="space-y-3 text-xs text-[#17231D]">
      <div className="bg-white border border-[#E2E6DF] rounded-xl p-3.5 space-y-1">
        <div className="font-bold text-[#103E32]">iPhone / Safari (iOS)</div>
        <p className="text-[#68746D]">
          Tap <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong>.
        </p>
      </div>
      <div className="bg-white border border-[#E2E6DF] rounded-xl p-3.5 space-y-1">
        <div className="font-bold text-[#103E32]">Android / Chrome</div>
        <p className="text-[#68746D]">
          Tap the <strong>⋮ Menu</strong> and tap <strong>Install app</strong> or{' '}
          <strong>Add to Home screen</strong>.
        </p>
      </div>
      <div className="bg-white border border-[#E2E6DF] rounded-xl p-3.5 space-y-1">
        <div className="font-bold text-[#103E32]">Desktop Chrome / Edge</div>
        <p className="text-[#68746D]">
          Click the <strong>Install</strong> icon on the right side of the browser address bar.
        </p>
      </div>
    </div>
  </BottomSheet>
);
