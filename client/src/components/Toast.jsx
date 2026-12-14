import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSqlSpy } from '../context/SqlSpyContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useSqlSpy();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-16 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const isError = t.type === 'error';
        const isSuccess = t.type === 'success';
        const border = isError
          ? 'border-[#EACACA] bg-[#FBEFEF] text-[#202124] dark:bg-[#382020] dark:border-[#592E2E] dark:text-[#F1F1EE]'
          : isSuccess
          ? 'border-[#CFE2D7] bg-[#EEF5F1] text-[#202124] dark:bg-[#1E3329] dark:border-[#2E5442] dark:text-[#F1F1EE]'
          : 'border-[#E8E7E2] bg-white text-[#202124] dark:bg-[#202124] dark:border-[#32353B] dark:text-[#F1F1EE]';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border shadow-md text-xs font-medium ${border}`}
          >
            {isError ? (
              <AlertCircle className="w-4 h-4 text-[#A63A3A] shrink-0 mt-0.5" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-[#2E6B4E] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#758579] shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-[#737373] hover:text-[#202124] dark:hover:text-[#F1F1EE]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
