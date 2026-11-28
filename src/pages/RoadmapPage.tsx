import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Plane,
  Repeat,
  Shirt,
  Ticket,
  TrainFront,
  TrendingUp,
  Users,
} from 'lucide-react';

const ROADMAP_MODULES = [
  {
    id: 'flights',
    title: 'Flight & hotel comparison',
    icon: Plane,
    horizon: 'Phase 2',
    desc: 'Compare base fares plus convenience fees and travel card multipliers within your Travel budget.',
  },
  {
    id: 'trains',
    title: 'Train & bus ticket offers',
    icon: TrainFront,
    horizon: 'Phase 2',
    desc: 'Zero-gateway-fee UPI routes and intercity bus coupon comparison.',
  },
  {
    id: 'tickets',
    title: 'Movie & event ticket comparison',
    icon: Ticket,
    horizon: 'Phase 2',
    desc: 'Match BOGO credit card quotas (ICICI, HDFC, Axis) before booking.',
  },
  {
    id: 'fashion',
    title: 'Fashion marketplace comparison',
    icon: Shirt,
    horizon: 'Phase 3',
    desc: 'Track SKU-level prices across Myntra, Ajio, and Tata Cliq.',
  },
  {
    id: 'family',
    title: 'Family budget sharing',
    icon: Users,
    horizon: 'Phase 3',
    desc: 'Shared household grocery & utility envelopes with combined essentials lists.',
  },
  {
    id: 'subscriptions',
    title: 'Subscription optimisation',
    icon: Repeat,
    horizon: 'Phase 3',
    desc: 'Spot underused renewals and compare telecom-bundled plans.',
  },
  {
    id: 'aa',
    title: 'Bank account aggregation',
    icon: Building2,
    horizon: 'Phase 4',
    desc: 'Consent-based RBI Account Aggregator integration for confirmed spend sync.',
  },
  {
    id: 'investments',
    title: 'Investment platform integration',
    icon: TrendingUp,
    horizon: 'Phase 4',
    desc: 'SEBI-compliant sweep of recorded monthly savings into partner mutual funds.',
  },
];

export const RoadmapPage: React.FC = () => {
  const navigate = useNavigate();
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
          <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32]">Future roadmap</h1>
          <p className="text-[11px] text-[#68746D]">Upcoming modules marked Coming later</p>
        </div>
      </header>

      <div className="space-y-2.5">
        {ROADMAP_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <div
              key={mod.id}
              className="bg-white border border-[#E2E6DF] rounded-2xl p-4 flex items-start gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#E6EFE3] text-[#103E32] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs sm:text-sm font-semibold text-[#17231D]">{mod.title}</h2>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F8F6F0] border border-[#E2E6DF] text-[#68746D] shrink-0">
                    Coming later
                  </span>
                </div>
                <p className="text-xs text-[#68746D] mt-1 leading-relaxed">{mod.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
