let sqlSpyHandler = null;

export function registerSqlSpyHandler(fn) {
  sqlSpyHandler = fn;
}

export async function apiFetch(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const res = await fetch(url, {
    ...options,
    headers,
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = { ok: false, error: { code: 'PARSE_ERROR', message: `HTTP ${res.status}` } };
  }

  if (json && Array.isArray(json._sqlLogs) && sqlSpyHandler) {
    sqlSpyHandler(json._sqlLogs);
  }

  if (!res.ok || !json?.ok) {
    const apiError = json?.error || {
      code: `HTTP_${res.status}`,
      message: res.statusText || 'Request failed',
    };
    const err = new Error(apiError.message || 'API Request failed');
    err.apiError = apiError;
    err.sqlLogs = json?._sqlLogs || [];
    throw err;
  }

  return json.data;
}
