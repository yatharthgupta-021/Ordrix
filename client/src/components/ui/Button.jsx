import React from 'react';

const VARIANTS = {
  primary:
    'bg-[#D97745] hover:bg-[#C46636] text-white border border-transparent disabled:bg-[#E8E7E2] dark:disabled:bg-[#32353B] disabled:text-[#8F8F8B]',
  secondary:
    'bg-white dark:bg-[#202124] hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E] text-[#202124] dark:text-[#F1F1EE] border border-[#E8E7E2] dark:border-[#32353B] disabled:opacity-50',
  ghost:
    'bg-transparent hover:bg-[#F5F5F2] dark:hover:bg-[#282A2E] text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE] border border-transparent disabled:opacity-40',
  destructive:
    'bg-[#A63A3A] hover:bg-[#8E2F2F] text-white border border-transparent disabled:opacity-50',
  icon:
    'bg-white dark:bg-[#202124] hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E] text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE] border border-[#E8E7E2] dark:border-[#32353B] p-0',
};

const SIZES = {
  sm: 'h-7 px-2.5 text-xs',
  md: 'h-8 px-3 text-xs',
  lg: 'h-9 px-4 text-[13px]',
  iconSm: 'h-7 w-7',
  iconMd: 'h-8 w-8',
};

export default function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const vCls = VARIANTS[variant] || VARIANTS.secondary;
  const sCls = SIZES[size] || SIZES.md;
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D97745] disabled:cursor-not-allowed ${vCls} ${sCls} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
