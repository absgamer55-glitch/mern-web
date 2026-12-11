// Filtering for the admin orders list: by time (1 / 7 / 30 days or a custom date range) and by status.
export const RANGES = [
  ['all', 'All time'],
  ['1', '1 day'],
  ['7', '7 days'],
  ['30', '30 days'],
  ['custom', 'Custom'],
];
export const emptyFilter = { range: 'all', from: '', to: '', status: 'all' };
export const isFiltered = (f) => f.range !== 'all' || f.status !== 'all';

const DAY = 24 * 60 * 60 * 1000;

// The time window as [start, end] in milliseconds (null = no limit on that side).
function windowOf(f) {
  if (f.range === 'all') return [null, null];
  if (f.range === 'custom') {
    let start = f.from ? new Date(`${f.from}T00:00:00`).getTime() : null;
    let end = f.to ? new Date(`${f.to}T23:59:59.999`).getTime() : null;
    if (start && end && start > end) [start, end] = [new Date(`${f.to}T00:00:00`).getTime(), new Date(`${f.from}T23:59:59.999`).getTime()];
    return [Number.isNaN(start) ? null : start, Number.isNaN(end) ? null : end];
  }
  return [Date.now() - Number(f.range) * DAY, null]; // "1 day" = the last 24 hours
}

export function filterByTime(orders, f) {
  const [start, end] = windowOf(f);
  if (start === null && end === null) return orders;
  return orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return (start === null || t >= start) && (end === null || t <= end);
  });
}

export const filterByStatus = (orders, status) => (status === 'all' ? orders : orders.filter((o) => o.status === status));
