import React from 'react';
import { MERCHANTS } from '../data/merchants';
import { MerchantId } from '../types';

interface MerchantBadgeProps {
  merchantId: MerchantId;
  compact?: boolean;
}

export const MerchantBadge: React.FC<MerchantBadgeProps> = ({ merchantId, compact = false }) => {
  const info = MERCHANTS[merchantId];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border border-[#E2E6DF]"
      style={{ backgroundColor: info.bgTint, color: info.color }}
    >
      <span
        className="w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center text-white shrink-0"
        style={{ backgroundColor: info.color }}
      >
        {info.shortName}
      </span>
      {!compact && <span className="text-[#17231D]">{info.name}</span>}
    </span>
  );
};
