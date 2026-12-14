import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlignLeft,
  ChevronRight,
  Database,
  Download,
  Eraser,
  Expand,
  GitFork,
  History,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Table2,
  Terminal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useSqlSpy } from '../context/SqlSpyContext';
import { highlightSql } from '../components/SqlSpyDrawer';
import { SCHEMA_RELATIONSHIPS, SCHEMA_TABLES } from '../data/schemaCatalog';

const DEFAULT_SQL = `SELECT o.order_id, o.order_status, o.total_amount,
       c.first_name, r.restaurant_name
FROM ORDERS o
JOIN CUSTOMER c ON o.customer_id = c.customer_id
JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
ORDER BY o.order_id DESC
LIMIT 25;`;

const TABLE_MAP = new Map(SCHEMA_TABLES.map((t) => [t.name, t]));
const CARD_WIDTH = 252;
const HEADER_H = 34;
const ROW_H = 21;

function getCardHeight(table, expanded) {
  const cols = expanded
    ? table.columns
    : table.columns.filter((c) => c.pk || c.fk || c.unique);
  return HEADER_H + Math.max(1, cols.length) * ROW_H + 10;
}

function getPort(table, side, expanded) {
  const h = getCardHeight(table, expanded);
  switch (side) {
    case 'top':
      return { x: table.x + CARD_WIDTH / 2, y: table.y };
    case 'bottom':
      return { x: table.x + CARD_WIDTH / 2, y: table.y + h };
    case 'left':
      return { x: table.x, y: table.y + h / 2 };
    case 'right':
    default:
      return { x: table.x + CARD_WIDTH, y: table.y + h / 2 };
  }
}

function buildOrthogonalPath(rel, p1, p2) {
  const offset = rel.laneOffset || 0;
  if (
    (rel.fromSide === 'top' && rel.toSide === 'bottom') ||
    (rel.fromSide === 'bottom' && rel.toSide === 'top')
  ) {
    const midY = (p1.y + p2.y) / 2 + offset;
    return `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`;
  }
  const midX = (p1.x + p2.x) / 2 + offset;
  return `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
}

function getCardinalityPos(p, side) {
  switch (side) {
    case 'top':
      return { x: p.x + 12, y: p.y - 8 };
    case 'bottom':
      return { x: p.x + 12, y: p.y + 15 };
    case 'left':
      return { x: p.x - 14, y: p.y - 6 };
    case 'right':
    default:
      return { x: p.x + 12, y: p.y - 6 };
  }
}

function formatSqlBasic(raw) {
  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN',
    'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'WITH',
  ];
  let formatted = raw.replace(/\s+/g, ' ').trim();
  keywords.forEach((kw) => {
    const regex = new RegExp(`\\s+(${kw})\\b`, 'gi');
    formatted = formatted.replace(regex, `\n$1`);
  });
  return formatted;
}

export default function DatabaseStudioPage() {
  const { health, showToast, darkMode } = useSqlSpy();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('tab') === 'erd' ? 'erd' : 'sql';
  const [studioTab, setStudioTab] = useState(initialTab);

  // Shared live table row counts
  const [counts, setCounts] = useState({});
  const [totalRows, setTotalRows] = useState(0);
  const [countsAvailable, setCountsAvailable] = useState(false);

  // SQL Workspace State (preserved across tab switches)
  const [sqlText, setSqlText] = useState(searchParams.get('sql') || DEFAULT_SQL);
  const [sqlResult, setSqlResult] = useState(null);
  const [sqlError, setSqlError] = useState(null);
  const [sqlStatus, setSqlStatus] = useState(null); // { ok, executionMs, rowCount }
  const [runningSql, setRunningSql] = useState(false);
  const [queryHistory, setQueryHistory] = useState([]);
  const [expandedSchemaTable, setExpandedSchemaTable] = useState('ORDERS');

  // ER Diagram State
  const initialErdTable = searchParams.get('table')?.toUpperCase();
  const [selectedEntity, setSelectedEntity] = useState(
    initialErdTable && TABLE_MAP.has(initialErdTable) ? initialErdTable : 'ORDERS'
  );
  const [erdExpandedAttrs, setErdExpandedAttrs] = useState(true);
  const [erdSearch, setErdSearch] = useState('');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [showMinimap, setShowMinimap] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [zoom, setZoom] = useState(0.76);
  const [pan, setPan] = useState({ x: 24, y: 20 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const erdContainerRef = useRef(null);

  useEffect(() => {
    apiFetch('/api/viva/schema-summary')
      .then((res) => {
        setCounts(res.counts || {});
        setTotalRows(res.totalRows || 0);
        setCountsAvailable(true);
      })
      .catch(() => {
        setCountsAvailable(false);
      });
  }, [health.datasetTier, health.totalRows]);

  const executeSql = useCallback(
    async (overrideSql, explainMode = false) => {
      const raw = (overrideSql ?? sqlText).trim();
      if (!raw || runningSql) return;
      const cleaned = raw.replace(/;+\s*$/, '');
      const target =
        explainMode && !/^EXPLAIN\b/i.test(cleaned) ? `EXPLAIN ${cleaned}` : raw;

      setRunningSql(true);
      setSqlError(null);
      try {
        const res = await apiFetch('/api/viva/custom-sql', {
          method: 'POST',
          body: JSON.stringify({ sql: target }),
        });
        setSqlResult(res);
        setSqlStatus({
          ok: true,
          executionMs: res.executionMs,
          rowCount: res.rowCount,
          isExplain: explainMode,
        });
        if (!explainMode) {
          setQueryHistory((prev) => [
            {
              id: `${Date.now()}`,
              sql: raw,
              executionMs: res.executionMs,
              rowCount: res.rowCount,
              time: new Date().toLocaleTimeString(),
            },
            ...prev.filter((h) => h.sql !== raw).slice(0, 14),
          ]);
        }
      } catch (err) {
        setSqlResult(null);
        setSqlError(
          err.apiError || {
            code: 'CONNECTION_ERROR',
            message: err.message || 'Unable to reach database server',
          }
        );
        setSqlStatus({ ok: false, executionMs: 0, rowCount: 0 });
      } finally {
        setRunningSql(false);
      }
    },
    [sqlText, runningSql]
  );

  // Handle deep-links from /viva or legacy redirects
  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'erd') setStudioTab('erd');
    else if (t === 'sql') setStudioTab('sql');

    const tbl = searchParams.get('table')?.toUpperCase();
    if (tbl && TABLE_MAP.has(tbl)) {
      setSelectedEntity(tbl);
    }

    const qSql = searchParams.get('sql');
    if (qSql) {
      setSqlText(qSql);
      setStudioTab('sql');
      if (searchParams.get('autorun') === '1') {
        executeSql(qSql);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const switchStudioTab = (next) => {
    setStudioTab(next);
    setSearchParams({ tab: next });
  };

  const handleQueryTableFromErd = (tableName) => {
    const query = `SELECT * FROM ${tableName} LIMIT 100;`;
    setSqlText(query);
    setStudioTab('sql');
    setSearchParams({ tab: 'sql' });
  };

  const handleExportCsv = () => {
    if (!sqlResult?.rows?.length) return;
    const cols = sqlResult.columns;
    const esc = (v) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [
      cols.join(','),
      ...sqlResult.rows.map((r) => cols.map((c) => esc(r[c])).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studio_query_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ERD Pan / Zoom / Fullscreen
  const handleMouseDown = (e) => {
    if (e.target.closest('[data-erd-card="true"]')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handleMouseUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.07 : -0.07;
    setZoom((z) => Math.min(1.45, Math.max(0.38, Number((z + delta).toFixed(2)))));
  };

  const fitToScreen = () => {
    setZoom(0.62);
    setPan({ x: 16, y: 12 });
  };

  const resetZoom = () => {
    setZoom(0.85);
    setPan({ x: 24, y: 20 });
  };

  const toggleFullscreen = () => {
    const el = erdContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => setIsFullscreen((f) => !f));
      } else {
        setIsFullscreen((f) => !f);
      }
    } else {
      document.exitFullscreen?.();
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const connectedRels = useMemo(
    () =>
      SCHEMA_RELATIONSHIPS.filter(
        (r) => r.from === selectedEntity || r.to === selectedEntity
      ),
    [selectedEntity]
  );

  const relatedEntities = useMemo(() => {
    const set = new Set([selectedEntity]);
    connectedRels.forEach((r) => {
      set.add(r.from);
      set.add(r.to);
    });
    return set;
  }, [selectedEntity, connectedRels]);

  const matchedSearchTables = useMemo(() => {
    const q = erdSearch.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      SCHEMA_TABLES.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.columns.some((c) => c.name.toLowerCase().includes(q))
      ).map((t) => t.name)
    );
  }, [erdSearch]);

  const activeTableMeta = TABLE_MAP.get(selectedEntity) || SCHEMA_TABLES[0];
  const lineCount = Math.max(6, sqlText.split('\n').length);

  return (
    <div className="space-y-4">
      {/* Unified Studio Header + Internal Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#202124] dark:text-[#F1F1EE]">
            Database Studio
          </h2>
          <p className="text-[13px] text-[#737373] dark:text-[#9AA0A6] mt-0.5">
            FOOD_DELIVERY_DB · 15 tables ·{' '}
            {countsAvailable ? `${totalRows.toLocaleString()} live rows` : 'Live count unavailable'}
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] p-0.5">
          <button
            type="button"
            onClick={() => switchStudioTab('sql')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold transition-colors ${
              studioTab === 'sql'
                ? 'bg-[#202124] dark:bg-[#D97745] text-white'
                : 'text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            SQL WORKSPACE
          </button>
          <button
            type="button"
            onClick={() => switchStudioTab('erd')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold transition-colors ${
              studioTab === 'erd'
                ? 'bg-[#202124] dark:bg-[#D97745] text-white'
                : 'text-[#737373] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#F1F1EE]'
            }`}
          >
            <GitFork className="w-3.5 h-3.5" />
            ER DIAGRAM
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: SQL WORKSPACE                                                  */}
      {/* ===================================================================== */}
      {studioTab === 'sql' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Schema / Table Browser */}
          <div className="lg:col-span-3 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
                Schema Browser (15)
              </span>
              <span className="font-mono text-[10.5px] text-[#737373]">MySQL 8.0</span>
            </div>

            <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] max-h-[640px] overflow-y-auto">
              {SCHEMA_TABLES.map((tbl) => {
                const isOpen = expandedSchemaTable === tbl.name;
                return (
                  <div key={tbl.name} className="text-xs">
                    <div className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSchemaTable(isOpen ? null : tbl.name)
                        }
                        className="flex items-center gap-1.5 font-mono text-[11.5px] font-medium text-left truncate flex-1"
                      >
                        <ChevronRight
                          className={`w-3.5 h-3.5 text-[#8F8F8B] transition-transform shrink-0 ${
                            isOpen ? 'rotate-90 text-[#D97745]' : ''
                          }`}
                        />
                        <span className="truncate">{tbl.name}</span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[10px] text-[#737373] dark:text-[#9AA0A6] tabular-nums">
                          {countsAvailable ? counts[tbl.name] ?? 0 : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSqlText(`SELECT * FROM ${tbl.name} LIMIT 100;`)}
                          className="px-1.5 py-0.5 rounded bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] hover:border-[#D97745] text-[10px] font-mono text-[#D97745]"
                          title={`Insert SELECT query for ${tbl.name}`}
                        >
                          Select
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-2.5 pt-1 bg-[#FAFAF8] dark:bg-[#1B1C1F] space-y-1 border-t border-[#E8E7E2] dark:border-[#32353B]">
                        {tbl.columns.map((c) => (
                          <div
                            key={c.name}
                            className="flex items-center justify-between gap-2 font-mono text-[10.5px]"
                          >
                            <span className="truncate text-[#202124] dark:text-[#F1F1EE]">
                              {c.pk && <span className="text-[#D97745] mr-1">PK</span>}
                              {!c.pk && c.fk && <span className="text-[#758579] mr-1">FK</span>}
                              {c.name}
                            </span>
                            <span className="text-[#8F8F8B] shrink-0">{c.type}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Editor + Execution Status + Results + Query History */}
          <div className="lg:col-span-9 space-y-4">
            <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
              {/* Toolbar */}
              <div className="px-4 py-2.5 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#202124] dark:text-[#F1F1EE]">
                    SQL Editor
                  </span>
                  <span className="text-[11px] text-[#737373] dark:text-[#9AA0A6]">
                    Ctrl+Enter to execute
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSqlText((s) => formatSqlBasic(s))}
                    className="h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] text-xs font-medium"
                  >
                    <AlignLeft className="w-3 h-3" /> Format
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSqlText('');
                      setSqlResult(null);
                      setSqlError(null);
                      setSqlStatus(null);
                    }}
                    className="h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] text-xs font-medium"
                  >
                    <Eraser className="w-3 h-3" /> Clear
                  </button>
                  {sqlResult?.rows?.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] text-xs font-medium"
                    >
                      <Download className="w-3 h-3" /> Export CSV
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={runningSql}
                    onClick={() => executeSql(undefined, true)}
                    className="h-7 inline-flex items-center gap-1 px-2.5 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] disabled:opacity-50 text-xs font-medium"
                  >
                    <Sparkles className="w-3 h-3 text-[#758579]" /> EXPLAIN
                  </button>
                  <button
                    type="button"
                    disabled={runningSql}
                    onClick={() => executeSql()}
                    className="h-7 inline-flex items-center gap-1.5 px-3 rounded bg-[#D97745] hover:bg-[#C46636] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                  >
                    <Play className="w-3 h-3" />
                    {runningSql ? 'Running...' : 'Run Query'}
                  </button>
                </div>
              </div>

              {/* Line-Numbered Monospace Editor */}
              <div className="flex bg-[#202124] text-[#E8E7E2] font-mono text-[12.5px] leading-6">
                <div className="py-3 px-3 bg-[#1B1C1F] border-r border-[#32353B] text-[#737373] select-none text-right min-w-[44px]">
                  {Array.from({ length: lineCount }, (_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>
                <textarea
                  rows={Math.min(14, Math.max(7, lineCount))}
                  value={sqlText}
                  onChange={(e) => setSqlText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      executeSql();
                    }
                  }}
                  spellCheck={false}
                  placeholder="Write a SELECT, WITH, SHOW, DESCRIBE, or EXPLAIN statement..."
                  className="flex-1 bg-[#202124] text-[#E8E7E2] p-3 font-mono text-[12.5px] leading-6 focus:outline-none resize-y"
                />
              </div>

              {/* Live Highlighted Preview + Execution Status Bar */}
              <div className="px-4 py-2 border-t border-[#32353B] bg-[#1B1C1F] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <div className="text-[#9AA0A6] truncate max-w-2xl">
                  {sqlText.trim() ? highlightSql(sqlText.replace(/\s+/g, ' ').slice(0, 120)) : 'Ready'}
                </div>
                {sqlStatus && (
                  <div className="flex items-center gap-3">
                    <span className={sqlStatus.ok ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'}>
                      {sqlStatus.ok ? 'SUCCESS' : 'ERROR'}
                    </span>
                    {sqlStatus.ok && (
                      <>
                        <span className="text-[#D97745] tabular-nums">{sqlStatus.executionMs} ms</span>
                        <span className="text-[#9AA0A6] tabular-nums">{sqlStatus.rowCount} rows</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Readable Error */}
            {sqlError && (
              <div className="p-3.5 rounded-lg bg-[#FBEFEF] dark:bg-[#382020] border border-[#EACACA] dark:border-[#592E2E] text-xs text-[#A63A3A] dark:text-[#FCA5A5]">
                <div className="font-mono font-semibold">
                  {sqlError.errno
                    ? `SQL ERROR · errno ${sqlError.errno} (${sqlError.code || 'MYSQL'})`
                    : sqlError.code === 'CONNECTION_ERROR'
                    ? 'CONNECTION ERROR'
                    : `VALIDATION ERROR (${sqlError.code || 'BAD_REQUEST'})`}
                </div>
                <div className="mt-1">{sqlError.message}</div>
              </div>
            )}

            {/* Results Table */}
            {sqlResult && (
              <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-[380px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#FAFAF8] dark:bg-[#282A2E] border-b border-[#E8E7E2] dark:border-[#32353B] text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6] sticky top-0">
                      <tr>
                        {sqlResult.columns.map((c) => (
                          <th key={c} className="py-2.5 px-4 whitespace-nowrap">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] font-mono text-[11.5px]">
                      {sqlResult.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, sqlResult.columns.length)}
                            className="py-8 text-center text-[#8F8F8B]"
                          >
                            Query returned 0 rows.
                          </td>
                        </tr>
                      ) : (
                        sqlResult.rows.map((r, i) => (
                          <tr key={i} className="hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E]">
                            {sqlResult.columns.map((c) => (
                              <td key={c} className="py-2 px-4 whitespace-nowrap">
                                {r[c] === null ? (
                                  <span className="text-[#8F8F8B] italic">NULL</span>
                                ) : (
                                  String(r[c])
                                )}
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

            {/* Session Query History */}
            {queryHistory.length > 0 && (
              <div className="bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] flex items-center gap-2">
                  <History className="w-3.5 h-3.5 text-[#737373]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] dark:text-[#9AA0A6]">
                    Session Query History
                  </span>
                </div>
                <div className="divide-y divide-[#E8E7E2] dark:divide-[#32353B] max-h-44 overflow-y-auto">
                  {queryHistory.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setSqlText(h.sql)}
                      className="w-full text-left px-4 py-2 hover:bg-[#FAFAF8] dark:hover:bg-[#282A2E] flex items-center justify-between gap-4 text-xs"
                    >
                      <span className="font-mono text-[11px] truncate text-[#202124] dark:text-[#F1F1EE]">
                        {h.sql.replace(/\s+/g, ' ')}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#737373] dark:text-[#9AA0A6] shrink-0 tabular-nums">
                        {h.rowCount} rows · {h.executionMs}ms · {h.time}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: INTERACTIVE ER DIAGRAM                                         */}
      {/* ===================================================================== */}
      {studioTab === 'erd' && (
        <div
          ref={erdContainerRef}
          className={`grid grid-cols-1 xl:grid-cols-12 gap-4 items-start ${
            isFullscreen ? 'bg-[#F5F5F2] dark:bg-[#161719] p-4' : ''
          }`}
        >
          {/* Canvas Workspace */}
          <div
            className={`${
              inspectorOpen ? 'xl:col-span-8 2xl:col-span-9' : 'xl:col-span-12'
            } bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden`}
          >
            {/* Diagram Toolbar */}
            <div className="px-4 py-2.5 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative mr-1">
                  <Search className="w-3.5 h-3.5 text-[#8F8F8B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={erdSearch}
                    onChange={(e) => setErdSearch(e.target.value)}
                    placeholder="Find table or column..."
                    className="h-7 pl-8 pr-7 w-44 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] text-xs focus:outline-none focus:border-[#D97745]"
                  />
                  {erdSearch && (
                    <button
                      type="button"
                      onClick={() => setErdSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8F8F8B] hover:text-[#202124] dark:hover:text-white"
                      aria-label="Clear table search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.1).toFixed(2))))}
                  className="h-7 w-7 inline-flex items-center justify-center rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.38, Number((z - 0.1).toFixed(2))))}
                  className="h-7 w-7 inline-flex items-center justify-center rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B]"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={fitToScreen}
                  className="h-7 inline-flex items-center gap-1 px-2 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] font-medium"
                >
                  <Maximize2 className="w-3 h-3" /> Fit
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  className="h-7 inline-flex items-center gap-1 px-2 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] font-medium"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
                <span className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6] px-1">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setErdExpandedAttrs(!erdExpandedAttrs)}
                  className={`h-7 inline-flex items-center gap-1 px-2.5 rounded border font-medium ${
                    erdExpandedAttrs
                      ? 'bg-[#202124] dark:bg-[#D97745] text-white border-[#202124] dark:border-[#D97745]'
                      : 'bg-white dark:bg-[#202124] text-[#202124] dark:text-[#F1F1EE] border-[#E8E7E2] dark:border-[#32353B]'
                  }`}
                >
                  <Table2 className="w-3 h-3" />
                  {erdExpandedAttrs ? 'Expanded Attrs' : 'Compact Keys'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMinimap(!showMinimap)}
                  className="h-7 px-2.5 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] text-xs font-medium"
                >
                  {showMinimap ? 'Hide Minimap' : 'Minimap'}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="h-7 w-7 inline-flex items-center justify-center rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124]"
                  title="Toggle Fullscreen"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(!inspectorOpen)}
                  className="h-7 w-7 inline-flex items-center justify-center rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124]"
                  title={inspectorOpen ? 'Collapse Inspector' : 'Open Inspector'}
                >
                  {inspectorOpen ? (
                    <PanelRightClose className="w-3.5 h-3.5" />
                  ) : (
                    <PanelRightOpen className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Interactive SVG Dot-Grid Canvas */}
            <div
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onWheel={handleWheel}
              className={`relative erd-dot-grid overflow-hidden cursor-grab active:cursor-grabbing select-none ${
                isFullscreen ? 'h-[calc(100vh-110px)]' : 'h-[690px]'
              }`}
            >
              <svg className="w-full h-full" viewBox="0 0 1840 1120">
                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {/* Orthogonal Relationship Connectors */}
                  {SCHEMA_RELATIONSHIPS.map((rel) => {
                    const fromTbl = TABLE_MAP.get(rel.from);
                    const toTbl = TABLE_MAP.get(rel.to);
                    if (!fromTbl || !toTbl) return null;

                    const isActive = rel.from === selectedEntity || rel.to === selectedEntity;
                    const p1 = getPort(fromTbl, rel.fromSide, erdExpandedAttrs);
                    const p2 = getPort(toTbl, rel.toSide, erdExpandedAttrs);
                    const pathD = buildOrthogonalPath(rel, p1, p2);
                    const c1 = getCardinalityPos(p1, rel.fromSide);
                    const c2 = getCardinalityPos(p2, rel.toSide);

                    const stroke = isActive
                      ? '#D97745'
                      : darkMode
                      ? '#4A4E57'
                      : '#C4C2BA';

                    return (
                      <g key={rel.id} opacity={isActive ? 1 : 0.45}>
                        <path
                          d={pathD}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={isActive ? 2 : 1.25}
                          strokeLinejoin="round"
                        />
                        {/* Connection Port Dots */}
                        <circle cx={p1.x} cy={p1.y} r={3} fill={stroke} />
                        <circle cx={p2.x} cy={p2.y} r={3} fill={stroke} />

                        {/* Cardinality Labels */}
                        <text
                          x={c1.x}
                          y={c1.y}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="600"
                          fill={isActive ? '#D97745' : darkMode ? '#9AA0A6' : '#737373'}
                        >
                          {rel.cardFrom}
                        </text>
                        <text
                          x={c2.x}
                          y={c2.y}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="600"
                          fill={isActive ? '#D97745' : darkMode ? '#9AA0A6' : '#737373'}
                        >
                          {rel.cardTo}
                        </text>
                      </g>
                    );
                  })}

                  {/* Structured Entity Cards (All 15 Actual Tables) */}
                  {SCHEMA_TABLES.map((tbl) => {
                    const isSel = tbl.name === selectedEntity;
                    const isRelated = relatedEntities.has(tbl.name);
                    const matchesSearch = !matchedSearchTables || matchedSearchTables.has(tbl.name);
                    const visibleCols = erdExpandedAttrs
                      ? tbl.columns
                      : tbl.columns.filter((c) => c.pk || c.fk || c.unique);
                    const cardH = getCardHeight(tbl, erdExpandedAttrs);
                    const opacity = !matchesSearch ? 0.2 : isRelated ? 1 : 0.45;

                    const cardBg = darkMode ? '#202124' : '#FFFFFF';
                    const headerBg = isSel
                      ? darkMode
                        ? '#33241C'
                        : '#FAF1EC'
                      : darkMode
                      ? '#282A2E'
                      : '#FAFAF8';
                    const borderColor = isSel
                      ? '#D97745'
                      : isRelated
                      ? '#758579'
                      : darkMode
                      ? '#32353B'
                      : '#D8D7D0';

                    return (
                      <g
                        key={tbl.name}
                        data-erd-card="true"
                        transform={`translate(${tbl.x}, ${tbl.y})`}
                        onClick={() => setSelectedEntity(tbl.name)}
                        className="cursor-pointer"
                        opacity={opacity}
                      >
                        {/* Subtle shadow */}
                        <rect
                          x={2}
                          y={3}
                          width={CARD_WIDTH}
                          height={cardH}
                          rx={6}
                          fill={darkMode ? 'rgba(0,0,0,0.28)' : 'rgba(32,33,36,0.05)'}
                        />
                        {/* Card Surface */}
                        <rect
                          x={0}
                          y={0}
                          width={CARD_WIDTH}
                          height={cardH}
                          rx={6}
                          fill={cardBg}
                          stroke={borderColor}
                          strokeWidth={isSel ? 2 : 1.2}
                        />
                        {/* Card Header */}
                        <path
                          d={`M 6 0 H ${CARD_WIDTH - 6} A 6 6 0 0 1 ${CARD_WIDTH} 6 V ${HEADER_H} H 0 V 6 A 6 6 0 0 1 6 0 Z`}
                          fill={headerBg}
                        />
                        <line
                          x1={0}
                          y1={HEADER_H}
                          x2={CARD_WIDTH}
                          y2={HEADER_H}
                          stroke={darkMode ? '#32353B' : '#E8E7E2'}
                          strokeWidth="1"
                        />
                        <text
                          x={11}
                          y={21}
                          fontSize="11.5"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="600"
                          fill={isSel ? '#D97745' : darkMode ? '#F1F1EE' : '#202124'}
                        >
                          {tbl.name}
                        </text>
                        <text
                          x={CARD_WIDTH - 10}
                          y={21}
                          textAnchor="end"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                          fill={darkMode ? '#9AA0A6' : '#737373'}
                        >
                          {countsAvailable ? counts[tbl.name] ?? 0 : '—'}
                        </text>

                        {/* Attributes */}
                        {visibleCols.map((col, idx) => {
                          const ry = HEADER_H + 17 + idx * ROW_H;
                          const badge = col.pk ? 'PK' : col.fk ? 'FK' : col.unique ? 'UQ' : '';
                          return (
                            <g key={col.name}>
                              {badge && (
                                <text
                                  x={11}
                                  y={ry}
                                  fontSize="9.5"
                                  fontFamily="JetBrains Mono, monospace"
                                  fontWeight="600"
                                  fill={col.pk ? '#D97745' : '#758579'}
                                >
                                  {badge}
                                </text>
                              )}
                              <text
                                x={badge ? 33 : 11}
                                y={ry}
                                fontSize="10.5"
                                fontFamily="JetBrains Mono, monospace"
                                fill={darkMode ? '#E8E7E2' : '#202124'}
                              >
                                {col.name}
                              </text>
                              <text
                                x={CARD_WIDTH - 10}
                                y={ry}
                                textAnchor="end"
                                fontSize="9.5"
                                fontFamily="JetBrains Mono, monospace"
                                fill="#8F8F8B"
                              >
                                {col.type.length > 14 ? `${col.type.slice(0, 13)}…` : col.type}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Optional Minimap */}
              {showMinimap && (
                <div className="hidden sm:block absolute bottom-3 right-3 w-44 h-28 bg-white/95 dark:bg-[#202124]/95 border border-[#E8E7E2] dark:border-[#32353B] rounded-md p-1.5 shadow-sm">
                  <svg viewBox="0 0 1840 1120" className="w-full h-full">
                    {SCHEMA_TABLES.map((t) => (
                      <rect
                        key={t.name}
                        x={t.x}
                        y={t.y}
                        width={CARD_WIDTH}
                        height={getCardHeight(t, erdExpandedAttrs)}
                        rx={12}
                        fill={
                          t.name === selectedEntity
                            ? '#D97745'
                            : relatedEntities.has(t.name)
                            ? '#758579'
                            : darkMode
                            ? '#32353B'
                            : '#D8D7D0'
                        }
                      />
                    ))}
                  </svg>
                </div>
              )}

              {/* Bottom Left Helper */}
              <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-[#202124]/95 border border-[#E8E7E2] dark:border-[#32353B] rounded-md px-3 py-1.5 text-[11px] flex flex-wrap items-center gap-3 text-[#737373] dark:text-[#9AA0A6]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm border border-[#D97745] bg-[#FAF1EC]" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm border border-[#758579]" />
                  Connected
                </span>
                <span className="font-mono text-[10px]">Drag to pan · Wheel to zoom</span>
              </div>
            </div>
          </div>

          {/* Collapsible Right-Side Schema Inspector */}
          {inspectorOpen && (
            <div className="xl:col-span-4 2xl:col-span-3 bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] rounded-lg overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#D97745]" />
                    <h3 className="font-mono text-sm font-semibold">{activeTableMeta.name}</h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#737373] dark:text-[#9AA0A6] tabular-nums">
                    {countsAvailable ? `${counts[activeTableMeta.name] ?? 0} rows` : 'Count unavailable'}
                  </span>
                </div>
                <p className="text-xs text-[#737373] dark:text-[#9AA0A6] mt-1">
                  {activeTableMeta.role}
                </p>
              </div>

              <div className="p-4 space-y-4 max-h-[540px] overflow-y-auto text-xs">
                <div>
                  <h4 className="text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6] mb-2">
                    Attributes & Constraints ({activeTableMeta.columns.length})
                  </h4>
                  <div className="border border-[#E8E7E2] dark:border-[#32353B] rounded-md divide-y divide-[#E8E7E2] dark:divide-[#32353B]">
                    {activeTableMeta.columns.map((col) => (
                      <div key={col.name} className="p-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-medium">{col.name}</span>
                          <span className="font-mono text-[10.5px] text-[#737373] dark:text-[#9AA0A6]">
                            {col.type}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 font-mono text-[9.5px]">
                          {col.pk && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FAF1EC] dark:bg-[#33241C] text-[#D97745] border border-[#EBD2C4] dark:border-[#543728]">
                              PK
                            </span>
                          )}
                          {col.fk && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FBF5E8] dark:bg-[#332B1D] text-[#94631F] dark:text-[#FCD34D] border border-[#ECDBB8] dark:border-[#524328]">
                              FK → {col.fk}
                            </span>
                          )}
                          {col.unique && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F1F4F2] dark:bg-[#222B25] text-[#758579] border border-[#D3DDD6] dark:border-[#344238]">
                              UNIQUE
                            </span>
                          )}
                          {col.check && (
                            <span className="px-1.5 py-0.5 rounded bg-[#EEF5F1] dark:bg-[#1E3329] text-[#2E6B4E] dark:text-[#6EE7B7] border border-[#CFE2D7] dark:border-[#2E5442]">
                              CHECK ({col.check})
                            </span>
                          )}
                          {col.notNull && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FAFAF8] dark:bg-[#282A2E] text-[#737373] border border-[#E8E7E2] dark:border-[#32353B]">
                              NOT NULL
                            </span>
                          )}
                          {col.note && (
                            <span className="px-1.5 py-0.5 rounded border border-dashed border-[#E8E7E2] dark:border-[#32353B] text-[#8F8F8B]">
                              {col.note}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-[11px] uppercase tracking-wider font-medium text-[#737373] dark:text-[#9AA0A6] mb-2">
                    Connected Relationships ({connectedRels.length})
                  </h4>
                  <div className="space-y-1.5">
                    {connectedRels.map((r) => {
                      const other = r.from === selectedEntity ? r.to : r.from;
                      return (
                        <div
                          key={r.id}
                          className="px-2.5 py-2 rounded-md bg-[#FAFAF8] dark:bg-[#282A2E] border border-[#E8E7E2] dark:border-[#32353B] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-[11px] truncate">
                              {r.from} ({r.cardFrom}:{r.cardTo}) {r.to}
                            </div>
                            <div className="font-mono text-[10px] text-[#8F8F8B]">
                              FK: {r.fk} · ON DELETE {r.onDelete}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedEntity(other)}
                            className="px-2 py-0.5 rounded border border-[#E8E7E2] dark:border-[#32353B] bg-white dark:bg-[#202124] hover:border-[#D97745] font-mono text-[10px] text-[#D97745] shrink-0"
                          >
                            {other}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-[#E8E7E2] dark:border-[#32353B] bg-[#FAFAF8] dark:bg-[#282A2E] space-y-2">
                <button
                  type="button"
                  onClick={() => handleQueryTableFromErd(activeTableMeta.name)}
                  className="w-full h-9 rounded-md bg-[#D97745] hover:bg-[#C46636] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Query Table in SQL Workspace
                </button>
                {activeTableMeta.crudTab && (
                  <button
                    type="button"
                    onClick={() => navigate(`/entities?tab=${activeTableMeta.crudTab}`)}
                    className="w-full h-8 rounded-md bg-white dark:bg-[#202124] border border-[#E8E7E2] dark:border-[#32353B] hover:bg-[#F5F5F2] dark:hover:bg-[#32353B] text-xs font-medium"
                  >
                    Open in Data Explorer
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
