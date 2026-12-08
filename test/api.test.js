import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';

process.env.NODE_ENV = 'test';
const KEY = 'test-key';
let server, base;

before(async () => {
  server = createServer(createApp({ apiKey: KEY }));
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

async function get(path, headers = { Authorization: `Bearer ${KEY}` }) {
  const res = await fetch(base + path, { headers });
  return { status: res.status, body: await res.json() };
}

test('stock: existing product', async () => {
  const r = await get('/v1/products/P001/stock');
  assert.equal(r.status, 200);
  assert.equal(r.body.quantity, 142);
  assert.equal(r.body.availability, 'in_stock');
});

test('stock: low and out of stock', async () => {
  assert.equal((await get('/v1/products/P006/stock')).body.availability, 'low_stock');
  assert.equal((await get('/v1/products/P003/stock')).body.availability, 'out_of_stock');
});

test('stock: lowercase ID is accepted', async () => {
  assert.equal((await get('/v1/products/p002/stock')).status, 200);
});

test('stock: unknown product -> 404', async () => {
  const r = await get('/v1/products/P999/stock');
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, 'not_found');
});

test('stock: invalid ID -> 400', async () => {
  for (const id of ['abc', 'P1', 'P0001', '%27%20OR%201%3D1', '%E0%A4%A']) {
    const r = await get(`/v1/products/${id}/stock`);
    assert.equal(r.status, 400, id);
    assert.equal(r.body.error.code, 'invalid_parameter');
  }
});

test('order: existing order with matching email', async () => {
  const r = await get('/v1/orders/ORD-1002/status?email=bob@example.com');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'shipped');
  assert.equal(r.body.tracking_number, 'TRK10002');
  assert.equal(r.body.email, undefined, 'email must not be echoed back');
});

test('order: email match is case-insensitive', async () => {
  assert.equal((await get('/v1/orders/ORD-1002/status?email=Bob@Example.com')).status, 200);
});

test('order: unknown order -> 404', async () => {
  const r = await get('/v1/orders/ORD-9999/status?email=bob@example.com');
  assert.equal(r.status, 404);
});

test('order: invalid ID -> 400', async () => {
  const r = await get('/v1/orders/12345/status?email=bob@example.com');
  assert.equal(r.status, 400);
});

test('order: missing or invalid email -> 400', async () => {
  assert.equal((await get('/v1/orders/ORD-1002/status')).status, 400);
  assert.equal((await get('/v1/orders/ORD-1002/status?email=not-an-email')).status, 400);
});

test('order: wrong email -> 403 refused', async () => {
  const r = await get('/v1/orders/ORD-1002/status?email=alice@example.com');
  assert.equal(r.status, 403);
  assert.equal(r.body.error.code, 'forbidden');
});

test('auth: missing key -> 401', async () => {
  const r = await get('/v1/products/P001/stock', {});
  assert.equal(r.status, 401);
});

test('auth: wrong key -> 401, X-API-Key header works', async () => {
  assert.equal((await get('/v1/products/P001/stock', { Authorization: 'Bearer nope' })).status, 401);
  assert.equal((await get('/v1/products/P001/stock', { 'X-API-Key': KEY })).status, 200);
});

test('auth is checked before validation (no info leak)', async () => {
  assert.equal((await get('/v1/products/abc/stock', {})).status, 401);
});

test('non-GET -> 405, unknown route -> 404, health and openapi are public', async () => {
  const res = await fetch(base + '/v1/products/P001/stock', { method: 'DELETE', headers: { Authorization: `Bearer ${KEY}` } });
  assert.equal(res.status, 405);
  assert.equal((await get('/nope')).status, 404);
  assert.equal((await get('/health', {})).status, 200);
  assert.equal((await get('/openapi.json', {})).body.openapi, '3.0.3');
});
