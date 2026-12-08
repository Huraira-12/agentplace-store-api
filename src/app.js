import { timingSafeEqual, randomUUID } from 'node:crypto';
import { products, orders, LOW_STOCK_THRESHOLD } from './data.js';
import { buildOpenApi } from './openapi.js';

const PRODUCT_ID = /^P\d{3}$/;
const ORDER_ID = /^ORD-\d{4}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS_TEXT = {
  pending_payment: 'Order placed, waiting for payment confirmation.',
  processing: 'Payment received, the order is being prepared.',
  shipped: 'The order has left the warehouse.',
  out_for_delivery: 'The courier is delivering the order today.',
  delivered: 'The order was delivered.',
  cancelled: 'The order was cancelled.',
  refunded: 'The order was refunded.',
};

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function keyMatches(given, expected) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function authorize(req, apiKey) {
  const auth = req.headers['authorization'] || '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (req.headers['x-api-key'] || '').trim();
  if (!given) throw new ApiError(401, 'unauthorized', 'Missing API key. Send "Authorization: Bearer <key>" or "X-API-Key: <key>".');
  if (!keyMatches(given, apiKey)) throw new ApiError(401, 'unauthorized', 'Invalid API key.');
}

function normalizeId(raw, pattern, label, example) {
  let id;
  try { id = decodeURIComponent(raw).trim().toUpperCase(); } catch { id = ''; }
  if (!pattern.test(id)) {
    throw new ApiError(400, 'invalid_parameter', `"${raw}" is not a valid ${label}. Expected format like ${example}.`);
  }
  return id;
}

function getStock(rawId) {
  const id = normalizeId(rawId, PRODUCT_ID, 'product ID', 'P001');
  const p = products.find((x) => x.id === id);
  if (!p) throw new ApiError(404, 'not_found', `No product with ID ${id}.`);
  const availability = p.quantity === 0 ? 'out_of_stock' : p.quantity <= LOW_STOCK_THRESHOLD ? 'low_stock' : 'in_stock';
  return { product_id: p.id, name: p.name, sku: p.sku, price: p.price, quantity: p.quantity, availability };
}

function getOrderStatus(rawId, query) {
  const id = normalizeId(rawId, ORDER_ID, 'order ID', 'ORD-1001');
  const email = (query.get('email') || '').trim().toLowerCase();
  if (!email) throw new ApiError(400, 'invalid_parameter', 'Query parameter "email" is required to look up an order.');
  if (email.length > 254 || !EMAIL.test(email)) throw new ApiError(400, 'invalid_parameter', `"${email}" is not a valid email address.`);

  const o = orders.find((x) => x.id === id);
  if (!o) throw new ApiError(404, 'not_found', `No order with ID ${id}.`);
  if (o.email !== email) throw new ApiError(403, 'forbidden', 'The email does not match this order. Order details can only be shared with the customer who placed it.');

  return {
    order_id: o.id,
    status: o.status,
    status_description: STATUS_TEXT[o.status],
    items: o.items.map((pid) => ({ product_id: pid, name: products.find((p) => p.id === pid)?.name })),
    total: o.total,
    tracking_number: o.tracking,
    last_updated: o.updated_at,
  };
}

export function createApp({ apiKey, publicUrl = '' }) {
  if (!apiKey) throw new Error('API_KEY is required');

  return (req, res) => {
    const requestId = randomUUID();
    res.setHeader('X-Request-Id', requestId);
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/+$/, '') || '/';
    let status = 200;

    try {
      if (req.method !== 'GET') throw new ApiError(405, 'method_not_allowed', 'Only GET is supported.');

      let m;
      if (path === '/health') {
        send(res, 200, { status: 'ok' });
      } else if (path === '/openapi.json') {
        send(res, 200, buildOpenApi(publicUrl || `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`));
      } else if ((m = path.match(/^\/v1\/products\/([^/]+)\/stock$/))) {
        authorize(req, apiKey);
        send(res, 200, getStock(m[1]));
      } else if ((m = path.match(/^\/v1\/orders\/([^/]+)\/status$/))) {
        authorize(req, apiKey);
        send(res, 200, getOrderStatus(m[1], url.searchParams));
      } else {
        throw new ApiError(404, 'not_found', `Unknown endpoint ${path}.`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        status = err.status;
        send(res, status, { error: { code: err.code, message: err.message, request_id: requestId } });
      } else {
        status = 500;
        console.error(err);
        send(res, 500, { error: { code: 'internal_error', message: 'Unexpected server error.', request_id: requestId } });
      }
    }
    if (process.env.NODE_ENV !== 'test') {
      console.log(`${new Date().toISOString()} ${req.method} ${url.pathname} ${status} ${requestId}`);
    }
  };
}
