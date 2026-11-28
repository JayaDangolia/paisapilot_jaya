import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTimeAgo } from '../utils/format';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, markAllNotificationsRead, markNotificationRead } = useApp();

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
          <div>
            <h1 className="font-editorial text-xl sm:text-2xl text-[#103E32]">Notifications</h1>
            <p className="text-[11px] text-[#68746D]">Savings & cycle alerts</p>
          </div>
        </div>
        <button
          onClick={markAllNotificationsRead}
          className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E6EFE3] text-[#103E32] text-xs font-semibold shrink-0"
        >
          <CheckCheck className="w-3.5 h-3.5" /> Mark read
        </button>
      </header>

      <div className="space-y-2.5">
        {state.notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => {
              markNotificationRead(n.id);
              if (n.actionRoute) navigate(n.actionRoute);
            }}
            className={`rounded-2xl p-4 border cursor-pointer transition-colors flex items-start justify-between gap-3 ${
              n.read ? 'bg-white border-[#E2E6DF]' : 'bg-[#E6EFE3]/55 border-[#91EFBC]'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#E2E6DF] text-[#103E32] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#17231D]">{n.title}</span>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-[#FF785E]" />}
                </div>
                <p className="text-xs text-[#68746D] mt-0.5">{n.message}</p>
                <span className="text-[10px] text-[#68746D] mt-1 block">
                  {formatTimeAgo(n.timestamp)}
                </span>
              </div>
            </div>
            {n.actionRoute && <ArrowRight className="w-4 h-4 text-[#103E32] shrink-0 mt-1" />}
          </div>
        ))}
      </div>
    </div>
  );
};
