import React, { useState } from 'react';
import { Droplets, Laptop, Package, ShoppingBasket } from 'lucide-react';
import { ProductCategory } from '../types';

interface ProductImageProps {
  src: string;
  alt: string;
  productId?: string;
  category?: ProductCategory;
  className?: string;
}

/**
 * Displays verified local product packshots on a clean white canvas with object-fit: contain.
 * Falls back to a neutral minimalist placeholder when an accurate image is unavailable.
 */
export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  category = 'groceries',
  className = 'w-14 h-14',
}) => {
  const [failed, setFailed] = useState(false);

  const Icon =
    category === 'electronics'
      ? Laptop
      : category === 'personal_care'
      ? Droplets
      : category === 'household'
      ? Package
      : ShoppingBasket;

  if (!src || failed) {
    return (
      <div
        className={`${className} rounded-xl bg-[#F4F3EE] border border-[#E2E6DF] flex flex-col items-center justify-center text-[#68746D] shrink-0 select-none`}
        aria-label={alt}
        title={alt}
      >
        <Icon className="w-5 h-5 stroke-[1.6]" />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-xl bg-white border border-[#E2E6DF] p-1 flex items-center justify-center shrink-0 overflow-hidden`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
