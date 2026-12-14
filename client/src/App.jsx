import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SqlSpyProvider, useSqlSpy } from './context/SqlSpyContext';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import SqlSpyDrawer from './components/SqlSpyDrawer';
import ToastContainer from './components/Toast';

import OverviewPage from './pages/OverviewPage';
import StorefrontPage from './pages/StorefrontPage';
import LiveTrackingPage from './pages/LiveTrackingPage';
import VerificationPage from './pages/VerificationPage';
import EntitiesCrudPage from './pages/EntitiesCrudPage';
import SupportFeedbackPage from './pages/SupportFeedbackPage';
import VivaModePage from './pages/VivaModePage';
import DatabaseStudioPage from './pages/DatabaseStudioPage';

const ROUTE_META = {
  '/': {
    title: 'Command Center',
    subtitle: 'Operational telemetry and live order overview',
  },
  '/storefront': {
    title: 'Storefront & Orders',
    subtitle: 'Restaurant catalog and atomic checkout',
  },
  '/tracking': {
    title: 'Live Fleet',
    subtitle: 'Chennai delivery map and lifecycle management',
  },
  '/verification': {
    title: 'Geo-Fence Guard',
    subtitle: 'Drop verification and mismatch audit',
  },
  '/entities': {
    title: 'Data Explorer',
    subtitle: 'Paginated relational CRUD operations',
  },
  '/support': {
    title: 'Support & Ratings',
    subtitle: 'Complaints resolution and customer feedback',
  },
  '/viva': {
    title: 'DBMS Viva Mode',
    subtitle: 'Report queries, constraint tests, and dataset switcher',
  },
  '/studio': {
    title: 'Database Studio',
    subtitle: 'SQL Workspace and interactive FOOD_DELIVERY_DB ER Diagram',
  },
};

function LegacyWorkbenchRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (!params.has('tab')) params.set('tab', 'sql');
  return <Navigate to={`/studio?${params.toString()}`} replace />;
}

function LegacyErdRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set('tab', 'erd');
  return <Navigate to={`/studio?${params.toString()}`} replace />;
}

function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDrawerOpen } = useSqlSpy();
  const location = useLocation();
  const meta = ROUTE_META[location.pathname] || ROUTE_META['/'];

  return (
    <div className="min-h-screen bg-[#F5F5F2] dark:bg-[#161719] text-[#202124] dark:text-[#F1F1EE] transition-colors overflow-x-hidden">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <ToastContainer />

      <div
        className={`transition-all duration-150 flex flex-col min-h-screen ${
          collapsed ? 'md:pl-[64px]' : 'md:pl-[228px]'
        } ${isDrawerOpen ? 'pb-[232px]' : 'pb-8'}`}
      >
        <TopBar
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-[1560px] w-full mx-auto">
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/storefront" element={<StorefrontPage />} />
            <Route path="/tracking" element={<LiveTrackingPage />} />
            <Route path="/verification" element={<VerificationPage />} />
            <Route path="/entities" element={<EntitiesCrudPage />} />
            <Route path="/support" element={<SupportFeedbackPage />} />
            <Route path="/viva" element={<VivaModePage />} />
            <Route path="/studio" element={<DatabaseStudioPage />} />
            <Route path="/queries" element={<Navigate to="/viva?tab=queries" replace />} />
            <Route path="/workbench" element={<LegacyWorkbenchRedirect />} />
            <Route path="/er-diagram" element={<LegacyErdRedirect />} />
          </Routes>
        </main>
      </div>

      <SqlSpyDrawer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SqlSpyProvider>
        <AppShell />
      </SqlSpyProvider>
    </BrowserRouter>
  );
}
