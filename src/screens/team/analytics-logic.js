// Analytics rules with no React and no DOM, so they can be unit tested.
export const DAY_MS = 86400000;
export const PRESETS = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['custom', 'Custom dates']];
export const STATUS_ORDER = [['TODO', 'To do'], ['IN_PROGRESS', 'In progress'], ['IN_REVIEW', 'In review'], ['DONE', 'Done'], ['CANCELLED', 'Cancelled']];

export const utcDay = date => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

// The API range is [from, to) in UTC, so a custom end date sends the next day.
export function reportQuery(filters, now = new Date()) {
  const params = new URLSearchParams();
  let from, to;
  if (filters.preset === 'custom') {
    if (!filters.from || !filters.to) return { text: filters.projectId ? `?projectId=${encodeURIComponent(filters.projectId)}` : '' };
    from = new Date(`${filters.from}T00:00:00Z`);
    to = new Date(new Date(`${filters.to}T00:00:00Z`).getTime() + DAY_MS);
    if (!(from < to)) return { error: 'The start date must be on or before the end date.' };
    if (to - from > 366 * DAY_MS) return { error: 'Choose a range of at most 366 days.' };
  } else {
    const days = Number(filters.preset) || 30;
    to = now;
    from = new Date(utcDay(now).getTime() - (days - 1) * DAY_MS);
  }
  params.set('from', from.toISOString());
  params.set('to', to.toISOString());
  if (filters.projectId) params.set('projectId', filters.projectId);
  return { text: `?${params}` };
}

// Picking "Custom dates" starts from the last 30 days.
export function withFilter(filters, name, value, now = new Date()) {
  const next = { ...filters, [name]: String(value || '') };
  if (name === 'preset' && next.preset === 'custom' && !next.from) {
    const today = utcDay(now);
    next.to = today.toISOString().slice(0, 10);
    next.from = new Date(today.getTime() - 29 * DAY_MS).toISOString().slice(0, 10);
  }
  return next;
}

export function rangeLabel(range) {
  if (!range?.from || !range?.to) return '';
  const format = date => new Date(date).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `from ${format(range.from)} to ${format(new Date(new Date(range.to).getTime() - 1))}`;
}

export const dayLabel = date => new Date(`${date}T00:00:00Z`).toLocaleDateString([], { day: 'numeric', month: 'short', timeZone: 'UTC' });
