import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/format';

export const ScanSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, budgetOverview } = useApp();

  const orderId = searchParams.get('orderId') ?? state.lastOrderId ?? 'PP-QR-DEMO';
  const tx = state.transactions.find((t) => t.orderId === orderId);

  const payee = tx?.merchantName ?? searchParams.get('payee') ?? 'Merchant';
  const paidAmount = tx?.amountPaid ?? Number(searchParams.get('amt') ?? 450);
  const categoryId = tx?.categoryId ?? searchParams.get('cat') ?? 'groceries';

  const catSummary = budgetOverview.categorySummaries.find(
    (c) => c.category.id === categoryId
  );
  const allocated = catSummary?.category.allocated ?? 5000;
  const spent = catSummary?.spent ?? paidAmount;
  const remaining = catSummary?.remaining ?? Math.max(0, allocated - spent);
  const barPct = allocated > 0 ? Math.min(100, Math.round((spent / allocated) * 100)) : 0;

  return (
    <div className="min-h-full py-2 flex flex-col justify-between">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="rounded-3xl bg-gradient-to-b from-[#103E32] to-[#082D23] text-white p-5 sm:p-6 space-y-5 shadow-xl"
      >
        {/* Success Icon & Headline */}
        <div className="text-center space-y-2.5 pt-2">
          <motion.div
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="w-16 h-16 rounded-full bg-[#38B27A] text-white flex items-center justify-center mx-auto shadow-lg"
          >
            <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
          </motion.div>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#91EFBC]">
            Payment Successful — Demo
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-white leading-tight">
            You paid {formatINR(paidAmount)}
          </h1>
          <p className="text-xs text-[#C7D7CE]">to {payee}</p>
        </div>

        {/* Budget Status Pill */}
        <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center text-xs font-semibold text-[#91EFBC]">
          {remaining >= 0
            ? `You're within your ${catSummary?.category.name.toLowerCase() ?? 'category'} budget ✓`
            : `${catSummary?.category.name ?? 'Category'} exceeded by ${formatINR(Math.abs(remaining))}`}
        </div>

        {/* Updated Category Budget Progress Card */}
        <div className="rounded-2xl bg-white text-[#17231D] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">
              Updated {catSummary?.category.name ?? 'Category'} Budget
            </span>
            <span className="font-mono text-[10px] text-[#68746D]">{orderId}</span>
          </div>

          <div className="flex items-baseline justify-between tabular-nums">
            <span className="text-sm font-bold text-[#103E32]">
              {formatINR(spent)} / {formatINR(allocated)}
            </span>
            <span className="text-xs font-semibold text-[#006B45]">
              {remaining >= 0 ? `${formatINR(remaining)} left` : `${formatINR(Math.abs(remaining))} over`}
            </span>
          </div>

          <div className="h-2 rounded-full bg-[#E6EFE3] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                remaining < 0 ? 'bg-[#FF785E]' : 'bg-[#006B45]'
              }`}
              style={{ width: `${barPct}%` }}
            />
          </div>

          <div className="pt-2 border-t border-[#E2E6DF] flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#68746D]">Updated daily allowance</span>
            <strong className="text-[#103E32]">{formatINR(budgetOverview.dailySafeToSpend)}/day</strong>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => navigate('/budget')}
            className="min-h-[46px] rounded-xl bg-white text-[#103E32] text-xs font-bold hover:bg-[#E6EFE3] transition-colors"
          >
            View updated budget
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-[46px] rounded-xl bg-white/15 border border-white/20 text-white text-xs font-semibold hover:bg-white/20 transition-colors"
          >
            Return home
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/transactions')}
          className="w-full text-center text-[11px] text-[#C7D7CE] hover:text-white underline"
        >
          View in Transaction History
        </button>
      </motion.div>
    </div>
  );
};
