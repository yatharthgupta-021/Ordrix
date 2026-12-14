import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Database,
  Headphones,
  LayoutDashboard,
  MapPin,
  ShieldAlert,
  Store,
  Table2,
  TerminalSquare,
  X,
} from 'lucide-react';
import { useSqlSpy } from '../context/SqlSpyContext';

export const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [{ to: '/', label: 'Command Center', icon: LayoutDashboard }],
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/storefront', label: 'Storefront & Orders', icon: Store },
      { to: '/tracking', label: 'Live Fleet', icon: MapPin },
      { to: '/verification', label: 'Geo-Fence Guard', icon: ShieldAlert },
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      { to: '/entities', label: 'Data Explorer', icon: Table2 },
      { to: '/support', label: 'Support & Ratings', icon: Headphones },
    ],
  },
  {
    label: 'DATABASE',
    items: [
      { to: '/studio', label: 'Database Studio', icon: Database },
      { to: '/viva', label: 'DBMS Viva Mode', icon: TerminalSquare },
    ],
  },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { health } = useSqlSpy();
  const isConnected = health.status === 'CONNECTED';

  const sidebarBody = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-[#202124] text-white border-r border-[#32353B]">
      {/* Wordmark Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#32353B]">
        {!collapsed || isMobileDrawer ? (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <rect x="1" y="1" width="12" height="12" rx="2.5" stroke="#D97745" strokeWidth="2" />
                <rect x="5" y="5" width="4" height="4" rx="1" fill="#F1F1EE" />
              </svg>
              <span className="font-semibold tracking-[0.08em] text-[13.5px] text-white uppercase">
                ORDRIX
              </span>
            </div>
            <p className="text-[10px] font-mono text-[#9AA0A6] tracking-wider truncate mt-0.5 pl-[22px]">
              FOOD_DELIVERY_DB
            </p>
          </div>
        ) : (
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            className="mx-auto"
            aria-hidden="true"
          >
            <rect x="1" y="1" width="12" height="12" rx="2.5" stroke="#D97745" strokeWidth="2" />
            <rect x="5" y="5" width="4" height="4" rx="1" fill="#F1F1EE" />
          </svg>
        )}

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1 rounded hover:bg-[#2A2C30] text-[#9AA0A6] hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-[#2A2C30] text-[#9AA0A6] hover:text-white transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation Hierarchy */}
      <nav className="flex-1 py-4 px-2.5 space-y-5 overflow-y-auto graphite-scroll">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {(!collapsed || isMobileDrawer) && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.08em] text-[#737373] uppercase">
                {group.label}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => isMobileDrawer && setMobileOpen(false)}
                  title={collapsed && !isMobileDrawer ? item.label : undefined}
                  className={({ isActive }) =>
                    `relative flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#2A2C30] text-white'
                        : 'text-[#A6A8AD] hover:bg-[#2A2C30]/60 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#D97745]" />
                      )}
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#D97745]' : 'text-[#8F8F8B]'
                        }`}
                        strokeWidth={1.75}
                      />
                      {(!collapsed || isMobileDrawer) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* MySQL Connection Footer */}
      <div className="p-3 border-t border-[#32353B]">
        <div
          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md bg-[#282A2E] border border-[#32353B] ${
            collapsed && !isMobileDrawer ? 'justify-center' : ''
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isConnected ? 'bg-[#758579]' : 'bg-[#A63A3A]'
            }`}
          />
          {(!collapsed || isMobileDrawer) && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-white">
                <span className="truncate">
                  MySQL {health.mysqlVersion?.split('-')[0] || '8.0'}
                </span>
                <Activity className="w-3 h-3 text-[#758579]" />
              </div>
              <p className="text-[10px] font-mono text-[#9AA0A6] truncate">
                {isConnected
                  ? `${health.datasetTier} · ${Number(health.totalRows || 0).toLocaleString()} rows`
                  : 'DISCONNECTED'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden md:block fixed top-0 left-0 bottom-0 z-30 transition-all duration-150 ${
          collapsed ? 'w-[64px]' : 'w-[228px]'
        }`}
      >
        {sidebarBody(false)}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex bg-[#202124]/50">
          <div className="w-[240px] h-full">{sidebarBody(true)}</div>
          <div className="flex-1" onClick={() => setMobileOpen(false)} />
        </div>
      )}
    </>
  );
}
