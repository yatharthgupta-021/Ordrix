import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, registerSqlSpyHandler } from '../api/client';

const SqlSpyContext = createContext(null);

export function SqlSpyProvider({ children }) {
  const [logs, setLogs] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('ordrix_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [health, setHealth] = useState({
    status: 'CONNECTING',
    database: 'FOOD_DELIVERY_DB',
    mysqlVersion: '8.0',
    totalRows: 0,
    orderCount: 0,
    datasetTier: 'SCALE',
  });
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('ordrix_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const pushLogs = useCallback((newLogs) => {
    if (!Array.isArray(newLogs) || newLogs.length === 0) return;
    setLogs((prev) => [...newLogs.slice().reverse(), ...prev].slice(0, 150));
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await apiFetch('/api/health');
      setHealth(data);
    } catch {
      setHealth((prev) => ({ ...prev, status: 'DISCONNECTED' }));
    }
  }, []);

  useEffect(() => {
    registerSqlSpyHandler(pushLogs);
    refreshHealth();
  }, [pushLogs, refreshHealth]);

  return (
    <SqlSpyContext.Provider
      value={{
        logs,
        isDrawerOpen,
        setIsDrawerOpen,
        clearLogs,
        health,
        refreshHealth,
        toasts,
        showToast,
        dismissToast,
        darkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </SqlSpyContext.Provider>
  );
}

export function useSqlSpy() {
  const ctx = useContext(SqlSpyContext);
  if (!ctx) throw new Error('useSqlSpy must be used inside SqlSpyProvider');
  return ctx;
}
