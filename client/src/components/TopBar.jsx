import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Moon, Search, Sun, Terminal } from 'lucide-react';
import { useSqlSpy } from '../context/SqlSpyContext';

export default function TopBar({ title, subtitle, onOpenMobileNav }) {
  const { health, logs, isDrawerOpen, setIsDrawerOpen, darkMode, toggleDarkMode } = useSqlSpy();
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    navigate(`/tracking?search=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-20 h-14 bg-white dark:bg-[#202124] border-b border-[#E8E7E2] dark:border-[#32353B] px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="min-w-0 flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="md:hidden h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#E8E7E2] dark:border-[#32353B] text-[#202124] dark:text-[#F1F1EE]"
          aria-label="Open navigation"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="min-w-0 flex items-center gap-3">
          <h1 className="text-[15px] font-semibold tracking-tight text-[#202124] dark:text-[#F1F1EE] truncate">
            {title}
          </h1>
          {subtitle && (
            <span className="hidden xl:inline-block text-xs text-[#737373] dark:text-[#9AA0A6] border-l border-[#E8E7E2] dark:border-[#32353B] pl-3 truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden sm:inline-flex items-center px-2 py-1 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] text-[11px] font-mono text-[#737373] dark:text-[#9AA0A6] tabular-nums">
          {health.datasetTier} · {Number(health.totalRows || 0).toLocaleString()} rows
        </span>

        <form onSubmit={handleSearch} className="relative hidden md:block">
          <Search className="w-3.5 h-3.5 text-[#8F8F8B] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Find order # or customer..."
            className="h-8 pl-8 pr-3 w-48 rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] text-xs text-[#202124] dark:text-[#F1F1EE] placeholder-[#8F8F8B] focus:outline-none focus:border-[#D97745]"
          />
        </form>

        <button
          type="button"
          onClick={toggleDarkMode}
          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#282A2E] text-[#737373] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-white transition-colors"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun className="w-3.5 h-3.5 text-[#D97745]" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-md text-xs font-mono font-medium border transition-colors ${
            isDrawerOpen
              ? 'bg-[#202124] text-white border-[#202124] dark:bg-[#D97745] dark:border-[#D97745]'
              : 'bg-white dark:bg-[#282A2E] text-[#202124] dark:text-[#F1F1EE] border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#FAFAF8]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-[#D97745]" />
          <span className="hidden sm:inline">SQL Spy</span>
          <span className="text-[11px] opacity-75">({logs.length})</span>
        </button>
      </div>
    </header>
  );
}
