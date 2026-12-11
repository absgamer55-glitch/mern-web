// Insta World Merchant API v2 (https://one-be.instaworld.pk/merchant-api/v2).
// The API key lives only in the server settings (INSTAWORLD_API_KEY). It is never sent to the browser.

const BASE = (process.env.INSTAWORLD_API_URL || 'https://one-be.instaworld.pk/merchant-api/v2').replace(/\/+$/, '');
const configured = () => !!process.env.INSTAWORLD_API_KEY;


// An error we want the admin to read as-is (bad city, prepaid order, ...).
function userError(message) { const e = new Error(message); e.userError = true; return e; }

async function request(method, path, { body, query, idempotencyKey, raw } = {}) {
  if (!configured()) { const e = new Error('Insta World is not connected. Add INSTAWORLD_API_KEY to the server settings.'); e.code = 'not_configured'; throw e; }
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.INSTAWORLD_API_KEY}`,
      Accept: raw ? 'application/pdf' : 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    const err = json.error || {};
    const e = new Error(err.message || `Insta World error ${res.status}`);
    e.status = res.status; e.code = err.code; e.details = err.details; e.requestId = err.request_id;
    throw e;
  }
  return raw ? Buffer.from(await res.arrayBuffer()) : res.json();
}

// ---------- reference data ----------
const cityName = (c) => (typeof c === 'string' ? c : c?.name || c?.city || c?.city_name || '');
let cityCache = { at: 0, list: [] };

async function cityNames() {
  if (cityCache.list.length && Date.now() - cityCache.at < 3600000) return cityCache.list;
  const r = await request('GET', '/cities');
  cityCache = { at: Date.now(), list: (r.data || []).map(cityName).filter(Boolean) };
  return cityCache.list;
}

const squash = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Insta World wants its exact city spelling (e.g. "LAHORE"). Match what the customer typed to it.
async function matchCity(input) {
  const list = await cityNames();
  const want = squash(input);
  if (!want) return null;
  const exact = list.find((c) => squash(c) === want);
  if (exact) return exact;
  const starts = list.filter((c) => squash(c).startsWith(want));
  if (starts.length === 1) return starts[0];
  return null;
}

let locationCache = null;
async function locationId() {
  if (process.env.INSTAWORLD_LOCATION_ID) return Number(process.env.INSTAWORLD_LOCATION_ID);
  if (locationCache) return locationCache;
  const r = await request('GET', '/locations');
  const list = r.data || [];
  if (list.length === 1) { locationCache = list[0].id; return locationCache; }
  throw userError(list.length
    ? 'Your Insta World account has several pickup locations. Add INSTAWORLD_LOCATION_ID to the server settings.'
    : 'No pickup location was found on your Insta World account.');
}

// ---------- helpers ----------
function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(4);
  else if (d.startsWith('92') && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith('3')) d = `0${d}`;
  return d;
}

const refFor = (order) => `FDS-${String(order._id).slice(-6).toUpperCase()}`;
const humanize = (code) => (code ? code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, ' ') : '');
const statusCode = (s) => {
  const v = s?.status;
  return typeof v === 'string' ? v : v?.code || v?.public_code || v?.status || '';
};
const courierName = (s) => (typeof s?.courier === 'string' ? s.courier : s?.courier?.name || s?.courier?.title || '');

// ---------- booking ----------
// itemKgs: the weight in kg of ONE bottle for each order line (same order as order.items). Insta World requires `kg` on every item.
async function createShipment(order, customerEmail, itemKgs = []) {
  const method = order.paymentMethod || 'cod';
  // Paid online (card, Easypaisa/JazzCash, or marked Paid by the admin) = prepaid: the courier must collect nothing.
  const prepaid = method !== 'cod' || order.paymentStatus === 'paid';
  let payment = { type: 'cod', amount: Math.round(order.total * 100) / 100 };
  if (prepaid) {
    if (order.paymentStatus !== 'paid') {
      throw userError('This order is not paid yet. Confirm the payment in Admin > Orders (mark it Paid), then book the parcel.');
    }
    // The exact word Insta World expects for a prepaid parcel comes from their API documentation
    // (Insta World portal > API Access). It is set in server/.env so it can be changed without touching code.
    const type = String(process.env.INSTAWORLD_PREPAID_TYPE || '').trim();
    if (!type) {
      throw userError('This order is already paid online. Set INSTAWORLD_PREPAID_TYPE in the server settings (the prepaid payment type from the Insta World API docs), restart the server, then book again. Or book it in the Insta World portal.');
    }
    const amount = Number(process.env.INSTAWORLD_PREPAID_AMOUNT || 0);
    payment = { type, amount: Number.isFinite(amount) && amount >= 0 ? amount : 0 };
  }
  const city = await matchCity(order.shipping?.city);
  if (!city) {
    const list = await cityNames();
    throw userError(`Insta World does not list "${order.shipping?.city}" as a destination. Check the spelling of the city. Examples: ${list.slice(0, 8).join(', ')}.`);
  }
  const [first, ...rest] = String(order.shipping?.name || '').trim().split(/\s+/);
  const body = {
    location_id: await locationId(),
    ref_no: refFor(order),
    payment,
    consignee: {
      first_name: first || 'Customer',
      last_name: rest.join(' ') || first || 'Customer',
      phone: normalizePhone(order.shipping?.phone),
      ...(customerEmail ? { email: customerEmail } : {}),
      address: order.shipping?.address,
      city,
    },
    items: order.items.map((i, n) => ({ name: i.name, quantity: i.qty, price: i.price, kg: itemKgs[n] > 0 ? itemKgs[n] : 0.3 })),
    open_parcel_feature: false,
  };
  // Same key + same order = never a duplicate booking. A new key is used after a cancelled shipment.
  const r = await request('POST', '/shipments', { body, idempotencyKey: `ftd-${order._id}-${order.bookingAttempts || 0}` });
  return r.data;
}

const getShipment = async (tn) => (await request('GET', `/shipments/${encodeURIComponent(tn)}`)).data;
const getEvents = async (tn) => (await request('GET', `/shipments/${encodeURIComponent(tn)}/events`)).data || [];
const cancelShipment = async (tn) => (await request('POST', `/shipments/${encodeURIComponent(tn)}/cancel`)).data;
const fetchAwb = (tn) => request('GET', `/shipments/${encodeURIComponent(tn)}/awb`, { raw: true });

// One call for everything that changed recently (recommended by Insta World instead of per-parcel polling).
async function listUpdatedSince(since) {
  const rows = [];
  let cursor;
  for (let page = 0; page < 10; page += 1) {
    const r = await request('GET', '/shipments', { query: { updated_since: since, limit: 200, cursor } });
    rows.push(...(r.data || []));
    cursor = r.meta?.next_cursor;
    if (!cursor) break;
  }
  return rows;
}

// ---------- turning their data into our order ----------
const ORDER_STATUS = {
  BOOKING_IN_PROCESS: 'shipped', BOOKED: 'shipped', PICKED_UP: 'shipped', IN_TRANSIT: 'shipped',
  OUT_FOR_DELIVERY: 'shipped', DELIVERY_ATTEMPT_FAILED: 'shipped', ACTION_REQUIRED: 'shipped', ON_HOLD: 'shipped',
  DELIVERED: 'delivered', RTO_RETURNED_TO_SHIPPER: 'returned',
};
const RANK = { pending: 0, confirmed: 1, shipped: 2, delivered: 3, returned: 3 };

// Orders only move forward, and a cancelled order is never touched.
function canAdvance(current, next) {
  if (current === 'cancelled') return false;
  if (next === 'returned') return current === 'shipped';
  return RANK[next] > RANK[current];
}

function applyShipment(order, shipment) {
  const code = statusCode(shipment);
  if (!code) return false;
  let changed = false;
  if (order.courierStatus !== code) { order.courierStatus = code; changed = true; }
  const next = ORDER_STATUS[code];
  if (next && canAdvance(order.status, next)) { order.status = next; changed = true; }
  const carrier = courierName(shipment);
  if (carrier && order.carrier !== carrier) { order.carrier = carrier; changed = true; }
  return changed;
}

function normEvent(ev) {
  const code = typeof ev.status === 'string' ? ev.status : ev.status?.code || ev.status_code || ev.code || '';
  const loc = ev.location || ev.city || ev.hub || '';
  const when = ev.recorded_at || ev.occurred_at || ev.created_at;
  return {
    status: code,
    message: String(ev.description || ev.message || ev.remarks || ev.status?.label || ev.status_label || humanize(code) || 'Update'),
    location: typeof loc === 'string' ? loc : loc?.name || '',
    at: when ? new Date(when) : new Date(),
    ref: `iw:${ev.id ?? ''}|${when || ''}|${code}`,
  };
}

const isIwEvent = (e) => /^iw(:|status:)/.test(String(e.ref || ''));

// Replace Insta World's part of the history with the latest list; our own entries (like "booked") stay.
function applyEvents(order, events) {
  const mine = order.trackingEvents.filter((e) => !isIwEvent(e));
  const fresh = events.map(normEvent);
  order.trackingEvents = [...mine, ...fresh].sort((a, b) => new Date(a.at) - new Date(b.at));
}

// For the bulk sync, which only knows the new status (not the full history).
function noteStatusChange(order, code) {
  const last = order.trackingEvents[order.trackingEvents.length - 1];
  if (!code || (last && last.status === code)) return;
  order.trackingEvents.push({ status: code, message: humanize(code), ref: `iwstatus:${code}` });
}

// Plain-language messages for the admin.
function friendly(e) {
  switch (e.code) {
    case 'not_configured': return e.message;
    case 'invalid_api_key': return 'Insta World rejected the API key. Create a new one in the Insta World portal (API Access) and update INSTAWORLD_API_KEY.';
    case 'account_inactive': case 'insufficient_scope': return 'Your Insta World account or key is not allowed to do this. Contact Insta World support.';
    case 'rate_limited': return 'Insta World says there were too many requests. Wait a minute and try again.';
    case 'invalid_phone': return 'Insta World rejected the phone number. It should look like 03XXXXXXXXX.';
    case 'booking_failed': return 'No courier accepted this shipment, so nothing was booked. You can try again.';
    case 'shipment_not_cancellable': return 'This parcel has already been picked up, so it can no longer be cancelled here.';
    case 'validation_error': case 'city_not_serviceable': case 'courier_unavailable': case 'location_not_owned':
      return `${e.message}${Array.isArray(e.details) && e.details.length ? ` (${JSON.stringify(e.details)})` : ''}`;
    default: return e.name === 'TimeoutError' ? 'Insta World took too long to answer. Try again.' : e.message || 'Insta World request failed.';
  }
}

module.exports = {
  configured, userError, friendly, cityNames, matchCity, normalizePhone, refFor, humanize, statusCode, courierName,
  createShipment, getShipment, getEvents, cancelShipment, fetchAwb, listUpdatedSince,
  applyShipment, applyEvents, noteStatusChange, canAdvance, normEvent,
};
