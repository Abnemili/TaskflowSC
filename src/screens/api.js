// Requests for screens that load their own data. Same rules as the classic
// apiCall(): cookies only, never cached, the server's message on failure.
export class RequestError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function call(path, { method = 'GET', body } = {}) {
  const init = { method, credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } };
  if (body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
  let response;
  try { response = await fetch(path, init); }
  catch { throw new RequestError('Unable to connect. Check your connection and try again.', 0); }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new RequestError(data?.error?.message || 'TaskFlow could not complete that request.', response.status);
  }
  return response.status === 204 ? null : response.json();
}

// Offset lists return at most 100 rows a page. A list is published only once
// every page has loaded; a failed page is an error, never a shorter list.
export async function listAll(path, field, isCurrent = () => true) {
  const limit = 100, rows = [], seen = new Set();
  for (let offset = 0; ; offset += limit) {
    if (!isCurrent()) return null;
    const data = await call(`${path}${path.includes('?') ? '&' : '?'}limit=${limit}&offset=${offset}`);
    if (!isCurrent()) return null;
    const page = data?.[field];
    if (!Array.isArray(page)) throw new RequestError(`TaskFlow could not read the ${field} response. Please try again.`, 502);
    let added = 0;
    for (const row of page) {
      const id = row?.id;
      if (id != null && seen.has(String(id))) continue;
      if (id != null) seen.add(String(id));
      rows.push(row); added++;
    }
    if (page.length < limit) return rows;
    if (!added) throw new RequestError(`The server repeated a page of ${field}. Please try again.`, 502);
  }
}

// Cursor lists reject offsets; they follow nextCursor until it runs out.
export async function cursorAll(path, field, isCurrent = () => true) {
  const rows = [], seenIds = new Set(), seenCursors = new Set();
  let cursor = null;
  for (;;) {
    if (!isCurrent()) return null;
    const data = await call(`${path}${path.includes('?') ? '&' : '?'}limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
    if (!isCurrent()) return null;
    if (!Array.isArray(data?.[field])) throw new RequestError(`The service returned an unreadable ${field} list.`, 502);
    for (const row of data[field]) {
      if (row.id != null && seenIds.has(row.id)) continue;
      if (row.id != null) seenIds.add(row.id);
      rows.push(row);
    }
    if (!data.nextCursor) return rows;
    if (typeof data.nextCursor !== 'string' || seenCursors.has(data.nextCursor) || !data[field].length) throw new RequestError(`The service repeated a page of ${field}. Please retry.`, 502);
    seenCursors.add(data.nextCursor); cursor = data.nextCursor;
  }
}
