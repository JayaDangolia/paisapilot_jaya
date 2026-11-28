import React from 'react';
import {
  Car,
  Film,
  HeartHandshake,
  Home,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  Wallet,
} from 'lucide-react';

export const BudgetIcon: React.FC<{ iconKey: string; className?: string }> = ({
  iconKey,
  className = 'w-5 h-5',
}) => {
  switch (iconKey) {
    case 'shopping-basket':
      return <ShoppingBasket className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'heart-handshake':
      return <HeartHandshake className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
    default:
      return <Wallet className={className} />;
  }
};
