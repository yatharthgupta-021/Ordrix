import React from 'react';
import { ChevronDown, Terminal, Trash2 } from 'lucide-react';
import { useSqlSpy } from '../context/SqlSpyContext';

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'ON', 'GROUP', 'BY',
  'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'INSERT', 'INTO', 'VALUES', 'UPDATE',
  'SET', 'DELETE', 'AND', 'OR', 'AS', 'IN', 'NOT', 'NULL', 'IS', 'WITH', 'OVER',
  'HAVING', 'DISTINCT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'BEGIN', 'COMMIT',
  'ROLLBACK', 'EXPLAIN', 'COUNT', 'SUM', 'AVG', 'ROUND', 'MIN', 'MAX', 'CONCAT',
  'SHOW', 'DESCRIBE', 'DESC', 'TIMESTAMPDIFF', 'GROUP_CONCAT',
]);

export function highlightSql(sql) {
  return String(sql)
    .split(/(\s+|,|;|\(|\))/)
    .map((tok, idx) => {
      const upper = tok.toUpperCase();
      if (SQL_KEYWORDS.has(upper)) {
        return (
          <span key={idx} className="text-[#D97745] font-medium">
            {tok}
          </span>
        );
      }
      if (/^'.*'$/.test(tok)) {
        return (
          <span key={idx} className="text-[#A3B5A8]">
            {tok}
          </span>
        );
      }
      if (/^\?$/.test(tok)) {
        return (
          <span key={idx} className="text-[#EBD2C4] font-semibold">
            {tok}
          </span>
        );
      }
      return <span key={idx}>{tok}</span>;
    });
}

export default function SqlSpyDrawer() {
  const { logs, isDrawerOpen, setIsDrawerOpen, clearLogs } = useSqlSpy();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 h-[220px] bg-[#202124] text-[#E8E7E2] border-t border-[#32353B] shadow-lg flex flex-col">
      <div className="h-9 px-4 border-b border-[#32353B] flex items-center justify-between bg-[#1B1C1F]">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-[#D97745]" />
          <span className="text-[11px] font-mono font-semibold tracking-wide text-white">
            SQL SPY
          </span>
          <span className="text-[11px] font-mono text-[#9AA0A6]">
            · {logs.length} queries
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={clearLogs}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-[#9AA0A6] hover:text-white hover:bg-[#2A2C30] transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-[#9AA0A6] hover:text-white hover:bg-[#2A2C30] transition-colors"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            Close
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto graphite-scroll px-4 py-2 space-y-1.5 font-mono text-[11.5px]">
        {logs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-[#8F8F8B]">
            No SQL statements captured yet.
          </div>
        ) : (
          logs.map((entry) => {
            const isErr = entry.status === 'ERROR';
            return (
              <div
                key={entry.id}
                className={`px-3 py-2 rounded border ${
                  isErr
                    ? 'bg-[#2C1E1E] border-[#592E2E]'
                    : 'bg-[#282A2E] border-[#32353B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px] mb-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        isErr ? 'text-[#FCA5A5]' : 'text-[#A3B5A8]'
                      }`}
                    >
                      {isErr ? `ERR ${entry.errno || ''}` : 'OK'}
                    </span>
                    <span className="text-[#D97745] tabular-nums">{entry.durationMs}ms</span>
                    <span className="text-[#9AA0A6] tabular-nums">{entry.rowCount} rows</span>
                  </div>
                  <span className="text-[#737373] tabular-nums">
                    {entry.timestamp?.slice(11, 23)}
                  </span>
                </div>
                <div className="text-[#E8E7E2] break-words leading-snug">
                  {highlightSql(entry.sql)}
                </div>
                {entry.params && entry.params.length > 0 && (
                  <div className="mt-0.5 text-[10.5px] text-[#9AA0A6]">
                    params: {JSON.stringify(entry.params)}
                  </div>
                )}
                {isErr && entry.errorMessage && (
                  <div className="mt-0.5 text-[10.5px] text-[#FCA5A5]">
                    {entry.errorMessage}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
