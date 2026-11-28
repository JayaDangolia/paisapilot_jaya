import React from 'react';

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
}

export const Wordmark: React.FC<WordmarkProps> = ({ size = 'md', light = false }) => {
  const sizeClass =
    size === 'sm'
      ? 'text-[22px]'
      : size === 'lg'
      ? 'text-[34px]'
      : 'text-[26px]';

  return (
    <span
      className={`font-editorial inline-flex items-baseline tracking-tight leading-none select-none ${sizeClass} ${
        light ? 'text-[#F8F6F0]' : 'text-[#103E32]'
      }`}
    >
      PaisaPilot<span className="text-[#FF785E]">.</span>
    </span>
  );
};
