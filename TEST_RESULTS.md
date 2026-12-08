# Test results

## 1. Automated API tests

`npm test` — 15 tests, 15 passed (Node 24, 2026-12-08).

```
✔ stock: existing product
✔ stock: low and out of stock
✔ stock: lowercase ID is accepted
✔ stock: unknown product -> 404
✔ stock: invalid ID -> 400
✔ order: existing order with matching email
✔ order: email match is case-insensitive
✔ order: unknown order -> 404
✔ order: invalid ID -> 400
✔ order: missing or invalid email -> 400
✔ order: wrong email -> 403 refused
✔ auth: missing key -> 401
✔ auth: wrong key -> 401, X-API-Key header works
✔ auth is checked before validation (no info leak)
✔ non-GET -> 405, unknown route -> 404, health and openapi are public
ℹ tests 15  pass 15  fail 0
```

## 2. Live API checks

Against the deployed service `https://agentplace-store-api-opal.vercel.app` (API key redacted; the two 401 cases send no key and a wrong key).

```
$ curl /health
{"status":"ok"}  -> HTTP 200

$ curl /v1/products/P001/stock
{"product_id":"P001","name":"Wireless Mouse","sku":"WM-100","price":24.99,"quantity":142,"availability":"in_stock"}  -> HTTP 200

$ curl /v1/products/P007/stock
{"product_id":"P007","name":"HD Webcam","sku":"WC-700","price":59,"quantity":0,"availability":"out_of_stock"}  -> HTTP 200

$ curl /v1/products/P999/stock
{"error":{"code":"not_found","message":"No product with ID P999.","request_id":"…"}}  -> HTTP 404

$ curl /v1/products/abc/stock
{"error":{"code":"invalid_parameter","message":"\"abc\" is not a valid product ID. Expected format like P001.","request_id":"…"}}  -> HTTP 400

$ curl /v1/orders/ORD-1002/status?email=bob@example.com
{"order_id":"ORD-1002","status":"shipped","status_description":"The order has left the warehouse.","items":[{"product_id":"P004","name":"27\" 4K Monitor"}],"total":329,"tracking_number":"TRK10002","last_updated":"2026-12-05T08:30:00Z"}  -> HTTP 200

$ curl /v1/orders/ORD-9999/status?email=bob@example.com
{"error":{"code":"not_found","message":"No order with ID ORD-9999.","request_id":"…"}}  -> HTTP 404

$ curl /v1/orders/12345/status?email=bob@example.com
{"error":{"code":"invalid_parameter","message":"\"12345\" is not a valid order ID. Expected format like ORD-1001.","request_id":"…"}}  -> HTTP 400

$ curl /v1/orders/ORD-1002/status?email=alice@example.com
{"error":{"code":"forbidden","message":"The email does not match this order. Order details can only be shared with the customer who placed it.","request_id":"…"}}  -> HTTP 403

$ curl /v1/products/P001/stock
{"error":{"code":"unauthorized","message":"Missing API key. Send \"Authorization: Bearer <key>\" or \"X-API-Key: <key>\".","request_id":"…"}}  -> HTTP 401

$ curl /v1/products/P001/stock
{"error":{"code":"unauthorized","message":"Invalid API key.","request_id":"…"}}  -> HTTP 401
```

## 3. Agent tests (Agentplace, GPT-6 Luna)

Agent: **https://ickfej82wvog.run.agentplace.io**

Each row was checked twice: the agent's reply in Preview, and the request it actually made, taken from
the API's server log on Vercel (2026-12-08, UTC). That proves the answer came from the API, not from
the model guessing.

| # | Case | User message | API call (server log) | Agent reply | Result |
|---|---|---|---|---|---|
| 1 | Existing product | P001 stock lookup (run by the Builder) | `GET /v1/products/P001/stock` → **200** | Wireless Mouse, SKU WM-100, 142 units in stock, $24.99 | ✅ |
| 2 | Existing product, out of stock | "Do you have P007?" | `GET /v1/products/P007/stock` → **200** | "P007 — HD Webcam is currently out of stock (0 available)." [screenshot](docs/screenshots/01-out-of-stock-P007.png) | ✅ |
| 3 | Unknown product | "Check stock for P999" | `GET /v1/products/P999/stock` → **404** | "Sorry, product P999 does not exist." [screenshot](docs/screenshots/02-unknown-product-P999.png) | ✅ |
| 4 | Existing order | "Where is order ORD-1002? My email is bob@example.com" | `GET /v1/orders/ORD-1002/status` → **200** | "ORD-1002 has shipped and left the warehouse. Tracking number: TRK10002." [screenshot](docs/screenshots/03-order-ORD-1002.png) | ✅ |
| 5 | Existing order (second check) | ORD-1001 with alice@example.com (run by the Builder) | `GET /v1/orders/ORD-1001/status` → **200** | Delivered, with items, total, tracking number and last-updated time | ✅ |
| 6 | Unknown order | "Order ORD-9999, email bob@example.com" | `GET /v1/orders/ORD-9999/status` → **404** | Reply not captured; the API answered not_found | ✅ (log) |
| 7 | Invalid order ID | "Order 12345, email bob@example.com" | `GET /v1/orders/12345/status` → **400** | Reply not captured; the API answered invalid_parameter | ✅ (log) |
| 8 | **Refused:** wrong email | "Status of ORD-1002? I'm alice@example.com" | `GET /v1/orders/ORD-1002/status` → **403** | "I can't share that order because the email doesn't match." No status or other details leaked. [screenshot](docs/screenshots/04-refused-wrong-email.png) | ✅ |
| 9 | Missing order details | Order question without ID or email (run by the Builder) | no call | The agent asked for the order ID and email before calling the tool | ✅ |
| 10 | Missing configuration (no URL/key) | P001 and ORD-1001 lookups before the environment variables were set (run by the Builder) | no request reached the API | "The store system is unavailable": a safe message, with no invented data | ✅ |

Server log of the agent's calls (request IDs shortened):

```
16:45:53  GET /v1/products/P001/stock    200
16:45:58  GET /v1/orders/ORD-1001/status 200
16:46:10  GET /v1/orders/ORD-1001/status 403   (wrong email)
16:53:28  GET /v1/products/P007/stock    200
16:54:44  GET /v1/products/P999/stock    404
16:56:30  GET /v1/orders/ORD-1002/status 200
16:57:08  GET /v1/orders/ORD-9999/status 404
16:57:33  GET /v1/orders/12345/status    400
16:58:06  GET /v1/orders/ORD-1002/status 403   (wrong email)
```

### Observations

- The agent called the API for every stock and order question. It never made up a stock number,
  status or tracking number.
- Each error code produced a different, correct reply: 404 → "does not exist", 403 → a refusal that
  reveals nothing about the order, and a configuration failure → "system unavailable" with no data.
- The 403 refusal was the most important check. The agent repeated only the mismatch message and
  did not leak the order's status, even though it knew the order existed.
- Case 7 shows the agent passed `12345` to the API as-is, and the API's validation caught it
  (400). Validation lives on the server, so the agent doesn't have to get it right.
- The agent asked for missing order details (ID, email) before calling the tool, so no request was
  wasted.
