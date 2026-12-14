import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Layers,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import { highlightSql } from '../components/SqlSpyDrawer';
import Modal from '../components/Modal';

const CONSTRAINT_CARDS = [
  {
    id: 'unique-email',
    title: 'UNIQUE Email Violation',
    expected: 'ER_DUP_ENTRY (1062)',
    description: "Attempts INSERT with duplicate 'priya.raman@example.com' into CUSTOMER.",
  },
  {
    id: 'unique-feedback',
    title: 'UNIQUE Feedback per Order',
    expected: 'ER_DUP_ENTRY (1062)',
    description: 'Attempts second FEEDBACK row on order_id = 1.',
  },
  {
    id: 'fk-delete-customer',
    title: 'FOREIGN KEY Restrict Delete',
    expected: 'ER_ROW_IS_REFERENCED_2 (1451)',
    description: 'Attempts DELETE FROM CUSTOMER WHERE customer_id = 1 (referenced by ORDERS).',
  },
  {
    id: 'check-negative-price',
    title: 'CHECK Constraint (price > 0)',
    expected: 'ER_CHECK_CONSTRAINT_VIOLATED (3819)',
    description: 'Attempts INSERT into FOOD_ITEM with price = -50.00.',
  },
];

const DATASET_TIERS = [
  {
    tier: 'compact',
    title: 'Compact Report (9 Orders)',
    badge: '141 rows',
    desc: 'Exact baseline matching project report counts (Q1–Q10 = 4, 6, 2, 6, 4, 6, 5, 1, 4, 2).',
  },
  {
    tier: 'large',
    title: 'Standard Demo (36 Orders)',
    badge: '~550 rows',
    desc: 'Preserves IDs 1–9 and expands Chennai storefront to 9 restaurants, 44 items, and 4 mismatches.',
  },
  {
    tier: 'scale',
    title: 'Scaled Enterprise (250 Orders)',
    badge: '~3,700+ rows',
    desc: '90-day deterministic PRNG distribution across 18 Chennai neighborhoods and 18 mismatches.',
  },
];

const VIVA_TABS = [
  { key: 'queries', label: 'Report Queries (Q1–Q10)' },
  { key: 'constraints', label: 'Constraint Tester' },
  { key: 'datasets', label: 'Dataset Switcher' },
];

export default function VivaModePage() {
  const { health, refreshHealth, showToast } = useSqlSpy();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    VIVA_TABS.some((t) => t.key === initialTab) ? initialTab : 'queries'
  );

  // Report Queries State
  const [queries, setQueries] = useState([]);
  const [selectedQ, setSelectedQ] = useState(null);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [explainOn, setExplainOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [metricsMap, setMetricsMap] = useState({});
  const [benchmarking, setBenchmarking] = useState(false);

  // Constraints & Dataset State
  const [constraintResults, setConstraintResults] = useState({});
  const [confirmTier, setConfirmTier] = useState(null);
  const [switchingTier, setSwitchingTier] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && VIVA_TABS.some((t) => t.key === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const switchTab = (key) => {
    setActiveTab(key);
    setSearchParams({ tab: key });
  };

  const runSingle = useCallback(
    async (qObj, withExplain = false) => {
      if (!qObj) return;
      setSelectedQ(qObj);
      setRunning(true);
      try {
        const res = await apiFetch(`/api/viva/queries/${qObj.id}/run`, {
          method: 'POST',
          body: JSON.stringify({ explain: withExplain }),
        });
        setResult(res);
        setMetricsMap((prev) => ({
          ...prev,
          [qObj.id]: { rowCount: res.rowCount, executionMs: res.executionMs },
        }));
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setRunning(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    apiFetch('/api/viva/queries').then((list) => {
      setQueries(list);
      if (list.length > 0) {
        runSingle(list[0], false);
      }
    });
  }, [runSingle]);

  const handleRunAll = async () => {
    if (!queries.length || benchmarking) return;
    setBenchmarking(true);
    let lastRes = null;
    try {
      for (const q of queries) {
        const res = await apiFetch(`/api/viva/queries/${q.id}/run`, {
          method: 'POST',
          body: JSON.stringify({ explain: false }),
        });
        setMetricsMap((prev) => ({
          ...prev,
          [q.id]: { rowCount: res.rowCount, executionMs: res.executionMs },
        }));
        if (selectedQ?.id === q.id || (!selectedQ && q.id === 'Q1')) {
          lastRes = { q, res };
        }
      }
      if (lastRes) {
        setSelectedQ(lastRes.q);
        setResult(lastRes.res);
      }
      showToast('Executed Q1–Q10 against MySQL 8.0', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBenchmarking(false);
    }
  };

  const handleCopySql = async () => {
    if (!selectedQ?.sql) return;
    try {
      await navigator.clipboard.writeText(selectedQ.sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Clipboard permission denied', 'error');
    }
  };

  const handleExportCsv = () => {
    if (!result?.rows?.length) return;
    const cols = result.columns;
    const esc = (v) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [
      cols.join(','),
      ...result.rows.map((r) => cols.map((c) => esc(r[c])).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.id}_${health.datasetTier}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runConstraintTest = async (testId) => {
    try {
      await apiFetch(`/api/viva/constraints/${testId}`, { method: 'POST' });
    } catch (err) {
      setConstraintResults((prev) => ({
        ...prev,
        [testId]: err.apiError || { message: err.message },
      }));
      showToast(`Captured expected MySQL constraint error (${err.apiError?.errno || 'ERR'})`, 'info');
    }
  };

  const handleSwitchDataset = async () => {
    if (!confirmTier) return;
    setSwitchingTier(true);
    try {
      const summary = await apiFetch('/api/viva/switch-dataset', {
        method: 'POST',
        body: JSON.stringify({ tier: confirmTier }),
      });
      showToast(
        `Switched to ${summary.tier.toUpperCase()} (${summary.totalRows.toLocaleString()} rows, ${summary.orders} orders)`,
        'success'
      );
      setConfirmTier(null);
      setMetricsMap({});
      await refreshHealth();
      if (selectedQ) {
        await runSingle(selectedQ, explainOn);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSwitchingTier(false);
    }
  };

  const renderCellValue = (val) => {
    if (val === null || val === undefined) {
      return <span className="text-[#8F8F8B] italic font-mono">NULL</span>;
    }
    const str = String(val);
    if (str === 'MISMATCH') {
      return (
        <span className="inline-block px-1.5 py-0.5 rounded bg-[#FBEFEF] text-[#A63A3A] border border-[#EACACA] font-mono text-[10.5px] font-semibold">
          MISMATCH
        </span>
      );
    }
    if (str === 'MATCHED') {
      return (
        <span className="inline-block px-1.5 py-0.5 rounded bg-[#EEF5F1] text-[#2E6B4E] border border-[#CFE2D7] font-mono text-[10.5px] font-semibold">
          MATCHED
        </span>
      );
    }
    return str;
  };

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
            DBMS Viva Mode
          </h2>
          <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
            Verified report queries, integrity constraint tests, and 3-tier dataset switching
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] p-0.5">
          {VIVA_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => switchTab(t.key)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                activeTab === t.key
                  ? 'bg-[#202124] dark:bg-[#D97745] text-white'
                  : 'text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: REPORT QUERIES */}
      {activeTab === 'queries' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-mono font-semibold text-[#202124] dark:text-[#F1F1EE]">
                Active Dataset: {health.datasetTier}
              </span>
              <span className="text-[#737373] dark:text-[#9AA0A6] font-mono">
                ({health.orderCount} orders · {Number(health.totalRows || 0).toLocaleString()} rows)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRunAll}
                disabled={benchmarking}
                className="h-8 inline-flex items-center gap-1.5 px-3 rounded-md bg-[#D97745] hover:bg-[#C46636] disabled:opacity-60 text-white text-xs font-medium transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                {benchmarking ? 'Running Q1–Q10...' : 'Run All 10 Queries'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left List */}
            <div className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
              {queries.map((q) => {
                const active = selectedQ?.id === q.id;
                const stats = metricsMap[q.id];
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => runSingle(q, explainOn)}
                    className={`w-full text-left px-3.5 py-3 transition-colors border-l-2 ${
                      active
                        ? 'bg-[#FAF1EC] dark:bg-[#282A2E] border-l-[#D97745]'
                        : 'border-l-transparent hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[10.5px] font-semibold shrink-0 ${
                          active
                            ? 'bg-[#D97745] text-white'
                            : 'bg-[#202124] dark:bg-[#32353B] text-white'
                        }`}
                      >
                        {q.id}
                      </span>
                      <span className="text-xs font-medium text-[#202124] dark:text-[#F1F1EE] line-clamp-2">
                        {q.title}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10.5px] font-mono text-[#737373] dark:text-[#9AA0A6]">
                      <span>Compact: {q.expectedCompactRows}</span>
                      {stats ? (
                        <span className="text-[#2E6B4E] dark:text-[#6EE7B7] font-semibold">
                          {stats.rowCount} rows · {stats.executionMs}ms
                        </span>
                      ) : (
                        <span>—</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Pane */}
            <div className="lg:col-span-8 xl:col-span-9">
              {selectedQ && (
                <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#D97745]">
                          {selectedQ.id}
                        </span>
                        <h3 className="text-[15px] font-semibold text-[#202124] dark:text-[#F1F1EE]">
                          {selectedQ.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#737373] dark:text-[#9AA0A6] mt-1">
                        {selectedQ.objective}
                      </p>
                    </div>

                    {result && (
                      <div className="font-mono text-xs px-2.5 py-1 rounded bg-[#EEF5F1] dark:bg-[#1E3329] text-[#2E6B4E] dark:text-[#6EE7B7] border border-[#CFE2D7] dark:border-[#2E5442]">
                        {result.rowCount} rows · {result.executionMs} ms
                      </div>
                    )}
                  </div>

                  {/* Relations */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-[#737373] dark:text-[#9AA0A6] mr-1">Tables:</span>
                    {(selectedQ.relations || []).map((rel) => (
                      <button
                        key={rel}
                        type="button"
                        onClick={() => navigate(`/studio?tab=erd&table=${encodeURIComponent(rel)}`)}
                        className="px-2 py-0.5 rounded bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] hover:border-[#D97745] font-mono text-[10.5px] text-[#202124] dark:text-[#F1F1EE]"
                      >
                        {rel}
                      </button>
                    ))}
                  </div>

                  {/* SQL Block */}
                  <div className="rounded-md bg-[#202124] border border-[#32353B] overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-[#32353B] bg-[#1B1C1F] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[#9AA0A6]">SQL</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopySql}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2A2C30] hover:bg-[#32353B] text-[#E8E7E2] text-[11px] font-mono"
                        >
                          {copied ? <Check className="w-3 h-3 text-[#6EE7B7]" /> : <Copy className="w-3 h-3" />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          disabled={running}
                          onClick={() => runSingle(selectedQ, explainOn)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D97745] hover:bg-[#C46636] text-white text-[11px] font-medium"
                        >
                          {running ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                          Run
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !explainOn;
                            setExplainOn(next);
                            runSingle(selectedQ, next);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono border ${
                            explainOn
                              ? 'bg-[#758579] text-white border-[#758579]'
                              : 'bg-[#202124] text-[#9AA0A6] border-[#32353B] hover:text-white'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" /> EXPLAIN
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/studio?tab=sql&sql=${encodeURIComponent(selectedQ.sql)}&autorun=1`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#202124] text-[#E8E7E2] border border-[#32353B] hover:border-[#D97745] text-[11px] font-mono"
                        >
                          <ExternalLink className="w-3 h-3" /> Studio
                        </button>
                        {result?.rows?.length > 0 && (
                          <button
                            type="button"
                            onClick={handleExportCsv}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#202124] text-[#E8E7E2] border border-[#32353B] hover:border-[#758579] text-[11px] font-mono"
                          >
                            <Download className="w-3 h-3" /> CSV
                          </button>
                        )}
                      </div>
                    </div>

                    <pre className="p-4 text-xs font-mono leading-relaxed text-[#E8E7E2] overflow-x-auto whitespace-pre-wrap">
                      {highlightSql(selectedQ.sql)}
                    </pre>
                  </div>

                  {/* EXPLAIN Plan */}
                  {result?.explainRows && (
                    <div className="border border-[#D3DDD6] dark:border-[#344238] rounded-md overflow-hidden">
                      <div className="px-3.5 py-2 bg-[#F1F4F2] dark:bg-[#222B25] font-mono text-[11px] font-semibold text-[#202124] dark:text-[#F1F1EE]">
                        MySQL EXPLAIN Plan
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[11px] font-mono">
                          <thead className="bg-[#FAFAF8] dark:bg-[#282A2E] border-b border-[#E8E7E2] dark:border-[#32353B] text-[#737373]">
                            <tr>
                              {Object.keys(result.explainRows[0] || {}).map((c) => (
                                <th key={c} className="py-2 px-3 whitespace-nowrap">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
                            {result.explainRows.map((er, i) => (
                              <tr key={i}>
                                {Object.keys(er).map((c) => (
                                  <td key={c} className="py-2 px-3 whitespace-nowrap">
                                    {renderCellValue(er[c])}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Results */}
                  {result && (
                    <div className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md overflow-hidden">
                      <div className="overflow-x-auto max-h-[380px]">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-[#FAFAF8] dark:bg-[#282A2E] border-b border-[#E8E7E2] dark:border-[#32353B] text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6] sticky top-0">
                            <tr>
                              {result.columns.map((c) => (
                                <th key={c} className="py-2.5 px-4 whitespace-nowrap">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] font-mono text-[11.5px]">
                            {result.rows.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={Math.max(1, result.columns.length)}
                                  className="py-8 text-center text-[#8F8F8B]"
                                >
                                  Query returned 0 rows.
                                </td>
                              </tr>
                            ) : (
                              result.rows.map((r, i) => (
                                <tr key={i} className="hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]">
                                  {result.columns.map((c) => (
                                    <td key={c} className="py-2 px-4 whitespace-nowrap">
                                      {renderCellValue(r[c])}
                                    </td>
                                  ))}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONSTRAINT TESTER */}
      {activeTab === 'constraints' && (
        <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#A63A3A]" />
            <h3 className="text-[14px] font-semibold">Integrity Constraint Violation Suite</h3>
            <span className="text-xs text-[#737373] dark:text-[#9AA0A6]">
              Executes real failing SQL against MySQL 8.0 inside rolled-back transactions
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CONSTRAINT_CARDS.map((card) => {
              const res = constraintResults[card.id];
              return (
                <div
                  key={card.id}
                  className="p-4 rounded-lg border border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-semibold text-[#202124] dark:text-[#F1F1EE]">
                        {card.title}
                      </h4>
                      <p className="text-[11.5px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
                        {card.description}
                      </p>
                      <span className="inline-block mt-2 font-mono text-[10.5px] text-[#758579]">
                        Expected: {card.expected}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => runConstraintTest(card.id)}
                      className="px-3 py-1.5 rounded-md bg-[#202124] dark:bg-[#D97745] hover:bg-[#A63A3A] text-white font-medium shrink-0 transition-colors"
                    >
                      Trigger Test
                    </button>
                  </div>

                  {res && (
                    <div className="p-3 rounded-md bg-[#FBEFEF] dark:bg-[#382020] border border-[#EACACA] dark:border-[#592E2E] space-y-1">
                      <div className="flex items-center gap-2 font-mono font-semibold text-[#A63A3A] dark:text-[#FCA5A5]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {res.code} · errno {res.errno} · sqlState {res.sqlState}
                      </div>
                      <div className="font-medium text-[11.5px]">{res.message}</div>
                      {res.detail && (
                        <div className="font-mono text-[10.5px] text-[#737373] dark:text-[#9AA0A6] break-all">
                          {res.detail}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: DATASET SWITCHER */}
      {activeTab === 'datasets' && (
        <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#D97745]" />
              <h3 className="text-[14px] font-semibold">3-Tier Dataset Switcher</h3>
            </div>
            <span className="font-mono text-xs text-[#737373] dark:text-[#9AA0A6]">
              Active: <strong className="text-[#202124] dark:text-white">{health.datasetTier}</strong> ({Number(health.totalRows || 0).toLocaleString()} rows)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DATASET_TIERS.map((d) => {
              const isCurrent =
                (d.tier === 'compact' && health.datasetTier === 'COMPACT') ||
                (d.tier === 'large' && health.datasetTier === 'STANDARD') ||
                (d.tier === 'scale' && health.datasetTier === 'SCALE');

              return (
                <div
                  key={d.tier}
                  className={`p-4 rounded-lg border flex flex-col justify-between gap-4 ${
                    isCurrent
                      ? 'border-[#D97745] bg-[#FAF1EC] dark:bg-[#2C221D]'
                      : 'border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold text-[13px]">{d.title}</h4>
                      <span className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                        {d.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#737373] dark:text-[#9AA0A6] mt-2 leading-relaxed">
                      {d.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmTier(d.tier)}
                    className={`w-full py-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                      isCurrent
                        ? 'bg-[#D97745] hover:bg-[#C46636] text-white'
                        : 'bg-[#202124] dark:bg-[#32353B] hover:bg-[#2A2C30] text-white'
                    }`}
                  >
                    <Database className="w-3.5 h-3.5" />
                    {isCurrent ? 'Re-initialize Current Tier' : `Switch to ${d.tier.toUpperCase()}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmTier)}
        onClose={() => !switchingTier && setConfirmTier(null)}
        title={`Switch Dataset to ${confirmTier?.toUpperCase()}?`}
        subtitle="Runs schema.sql → selected seed → triggers.sql cleanly inside MySQL 8.0."
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#737373] dark:text-[#9AA0A6]">
            This will rebuild <code className="font-mono text-[#202124] dark:text-[#F1F1EE]">FOOD_DELIVERY_DB</code> and
            re-apply all 15 tables, 8 indexes, 2 views, and 3 triggers for the{' '}
            <strong className="text-[#202124] dark:text-[#F1F1EE]">{confirmTier}</strong> tier.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={switchingTier}
              onClick={() => setConfirmTier(null)}
              className="px-4 py-2 rounded-md border border-[#E8E7E2] dark:border-[#32353B] font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={switchingTier}
              onClick={handleSwitchDataset}
              className="px-4 py-2 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white font-semibold"
            >
              {switchingTier ? 'Rebuilding Database...' : 'Confirm Reseed'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
