import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaginationBar({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  pageSizes = [15, 25, 50],
}) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] text-xs text-[#737373] dark:text-[#9AA0A6]">
      <div className="flex items-center gap-3">
        <span className="font-mono tabular-nums">
          Showing <strong className="text-[#202124] dark:text-[#F1F1EE]">{start}–{end}</strong> of{' '}
          <strong className="text-[#202124] dark:text-[#F1F1EE]">{total.toLocaleString()}</strong>
        </span>
        {onLimitChange && (
          <div className="flex items-center gap-1.5">
            <span className="text-[#8F8F8B]">Rows:</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-2 py-1 bg-[#FAFAF8] dark:bg-[#282A2E] text-[#202124] dark:text-[#F1F1EE] font-mono text-xs focus:outline-none focus:border-[#D97745]"
            >
              {pageSizes.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] hover:bg-[#F5F5F2] dark:hover:bg-[#2C2E33] disabled:opacity-40 disabled:cursor-not-allowed font-medium text-[#202124] dark:text-[#F1F1EE]"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <span className="px-2.5 py-1 font-mono tabular-nums text-[#202124] dark:text-[#F1F1EE]">
          Page {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] hover:bg-[#F5F5F2] dark:hover:bg-[#2C2E33] disabled:opacity-40 disabled:cursor-not-allowed font-medium text-[#202124] dark:text-[#F1F1EE]"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
