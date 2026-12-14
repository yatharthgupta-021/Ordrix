import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-xl' }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202124]/40 backdrop-blur-[2px]">
      <div
        className={`w-full ${maxWidth} bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E]">
          <div>
            <h3 className="text-sm font-semibold text-[#202124] dark:text-[#F1F1EE]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#737373] dark:text-[#9AA0A6] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#737373] hover:text-[#202124] dark:hover:text-[#F1F1EE] hover:bg-[#F1F1ED] dark:hover:bg-[#32353B] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto text-[#202124] dark:text-[#F1F1EE]">{children}</div>
      </div>
    </div>
  );
}
