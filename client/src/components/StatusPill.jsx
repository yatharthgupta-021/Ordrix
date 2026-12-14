import React from 'react';

const STYLES = {
  // Success
  DELIVERED: 'bg-[#EEF5F1] text-[#2E6B4E] border-[#CFE2D7] dark:bg-[#1E3329] dark:text-[#6EE7B7] dark:border-[#2E5442]',
  MATCHED: 'bg-[#EEF5F1] text-[#2E6B4E] border-[#CFE2D7] dark:bg-[#1E3329] dark:text-[#6EE7B7] dark:border-[#2E5442]',
  SUCCESS: 'bg-[#EEF5F1] text-[#2E6B4E] border-[#CFE2D7] dark:bg-[#1E3329] dark:text-[#6EE7B7] dark:border-[#2E5442]',
  AVAILABLE: 'bg-[#EEF5F1] text-[#2E6B4E] border-[#CFE2D7] dark:bg-[#1E3329] dark:text-[#6EE7B7] dark:border-[#2E5442]',
  RESOLVED: 'bg-[#EEF5F1] text-[#2E6B4E] border-[#CFE2D7] dark:bg-[#1E3329] dark:text-[#6EE7B7] dark:border-[#2E5442]',
  ACTIVE: 'bg-[#EEF5F1] text-[#2E6B4E] border-[#CFE2D7] dark:bg-[#1E3329] dark:text-[#6EE7B7] dark:border-[#2E5442]',

  // Warning
  PREPARING: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  READY_FOR_PICKUP: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  PICKED_UP: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  OUT_FOR_DELIVERY: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  IN_TRANSIT: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  PENDING: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  BUSY: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  IN_PROGRESS: 'bg-[#FBF5F8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',
  REFUNDED: 'bg-[#FBF5E8] text-[#94631F] border-[#ECDBB8] dark:bg-[#332B1D] dark:text-[#FCD34D] dark:border-[#524328]',

  // Error
  MISMATCH: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',
  FAILED: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',
  CANCELLED: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',
  OPEN: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',
  OUT_OF_STOCK: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',
  UNAVAILABLE: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',
  INACTIVE: 'bg-[#FBEFEF] text-[#A63A3A] border-[#EACACA] dark:bg-[#382020] dark:text-[#FCA5A5] dark:border-[#592E2E]',

  // Neutral
  PLACED: 'bg-[#F0F0EC] text-[#5F6368] border-[#DEDED8] dark:bg-[#282A2E] dark:text-[#D1D5DB] dark:border-[#32353B]',
  CONFIRMED: 'bg-[#F0F0EC] text-[#5F6368] border-[#DEDED8] dark:bg-[#282A2E] dark:text-[#D1D5DB] dark:border-[#32353B]',
  ASSIGNED: 'bg-[#F0F0EC] text-[#5F6368] border-[#DEDED8] dark:bg-[#282A2E] dark:text-[#D1D5DB] dark:border-[#32353B]',
  OFFLINE: 'bg-[#F0F0EC] text-[#5F6368] border-[#DEDED8] dark:bg-[#282A2E] dark:text-[#D1D5DB] dark:border-[#32353B]',
  HOME: 'bg-[#FAF1EC] text-[#D97745] border-[#EBD2C4] dark:bg-[#33241C] dark:text-[#E59870] dark:border-[#543728]',
  WORK: 'bg-[#F1F4F2] text-[#758579] border-[#D3DDD6] dark:bg-[#222B25] dark:text-[#A3B5A8] dark:border-[#344238]',
  OTHER: 'bg-[#F0F0EC] text-[#5F6368] border-[#DEDED8] dark:bg-[#282A2E] dark:text-[#D1D5DB] dark:border-[#32353B]',
};

export default function StatusPill({ status, className = '' }) {
  const key = String(status || '').toUpperCase();
  const style =
    STYLES[key] ||
    'bg-[#F0F0EC] text-[#5F6368] border-[#DEDED8] dark:bg-[#282A2E] dark:text-[#D1D5DB] dark:border-[#32353B]';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-semibold tracking-wide border font-mono uppercase whitespace-nowrap ${style} ${className}`}
    >
      {key.replace(/_/g, ' ')}
    </span>
  );
}
