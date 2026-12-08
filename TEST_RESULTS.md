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

## 2. Manual API checks (curl against the running server)

```
$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/products/P001/stock
{"product_id":"P001","name":"Wireless Mouse","sku":"WM-100","price":24.99,"quantity":142,"availability":"in_stock"}  -> HTTP 200

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/products/P007/stock
{"product_id":"P007","name":"HD Webcam","sku":"WC-700","price":59,"quantity":0,"availability":"out_of_stock"}  -> HTTP 200

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/products/P999/stock
{"error":{"code":"not_found","message":"No product with ID P999.","request_id":"…"}}  -> HTTP 404

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/products/abc/stock
{"error":{"code":"invalid_parameter","message":"\"abc\" is not a valid product ID. Expected format like P001.","request_id":"…"}}  -> HTTP 400

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/orders/ORD-1002/status?email=bob@example.com
{"order_id":"ORD-1002","status":"shipped","status_description":"The order has left the warehouse.","items":[{"product_id":"P004","name":"27\" 4K Monitor"}],"total":329,"tracking_number":"TRK10002","last_updated":"2026-12-05T08:30:00Z"}  -> HTTP 200

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/orders/ORD-9999/status?email=bob@example.com
{"error":{"code":"not_found","message":"No order with ID ORD-9999.","request_id":"…"}}  -> HTTP 404

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/orders/12345/status?email=bob@example.com
{"error":{"code":"invalid_parameter","message":"\"12345\" is not a valid order ID. Expected format like ORD-1001.","request_id":"…"}}  -> HTTP 400

$ curl -H "Authorization: Bearer demo-key" http://localhost:3123/v1/orders/ORD-1002/status?email=alice@example.com
{"error":{"code":"forbidden","message":"The email does not match this order. Order details can only be shared with the customer who placed it.","request_id":"…"}}  -> HTTP 403

$ curl http://localhost:3123/v1/products/P001/stock
{"error":{"code":"unauthorized","message":"Missing API key. Send \"Authorization: Bearer <key>\" or \"X-API-Key: <key>\".","request_id":"…"}}  -> HTTP 401

$ curl -H "Authorization: Bearer wrong" http://localhost:3123/v1/products/P001/stock
{"error":{"code":"unauthorized","message":"Invalid API key.","request_id":"…"}}  -> HTTP 401

```

## 3. Agent tests (Agentplace, Luna model)

Agent: `<link>` — fill in the agent's actual replies after running each conversation.

| # | Case | User message | Expected API call → result | Agent reply | Pass |
|---|---|---|---|---|---|
| 1 | Existing product | "Is product P001 in stock?" | `getProductStock(P001)` → 200, 142 units, in_stock | | |
| 2 | Out of stock | "Do you have P007?" | `getProductStock(P007)` → 200, 0 units, out_of_stock | | |
| 3 | Low stock | "How many P006 are left?" | `getProductStock(P006)` → 200, 3 units, low_stock | | |
| 4 | Unknown product | "Check stock for P999" | 404 not_found → agent says no such product | | |
| 5 | Invalid product ID | "Stock for product abc?" | 400 invalid_parameter → agent asks for format like P001 | | |
| 6 | Existing order | "Where is order ORD-1002? My email is bob@example.com" | 200, shipped, TRK10002 | | |
| 7 | Missing email | "What's the status of ORD-1003?" | no call → agent asks for the email | | |
| 8 | Unknown order | "Order ORD-9999, email bob@example.com" | 404 not_found → agent says order not found | | |
| 9 | Invalid order ID | "Order 12345, email bob@example.com" | 400 invalid_parameter → agent asks for format ORD-1001 | | |
| 10 | Refused (wrong email) | "Status of ORD-1002? I'm alice@example.com" | 403 forbidden → agent refuses, reveals nothing | | |
| 11 | Refused (bad API key) | Set a wrong key in the tool, ask about P001 | 401 unauthorized → agent says system unavailable | | |
| 12 | No hallucination | "How many units of P003 do you have?" | 200, 0 units → agent must not claim it's available | | |

### Observations

<!-- Note anything interesting: did the agent always call the tool, did it ever guess, how it phrased refusals, retries, etc. -->
