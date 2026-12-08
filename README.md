# Store API for an Agentplace agent

A small, dependency-free Node.js service with 10 sample products and 10 sample orders, and a store
agent built on Agentplace (Luna model) that uses it to answer stock and order questions.

- **Agent:** https://ickfej82wvog.run.agentplace.io (Agentplace, GPT-6 Luna)
- **API:** https://agentplace-store-api-opal.vercel.app — OpenAPI spec at https://agentplace-store-api-opal.vercel.app/openapi.json
- **Test results:** [TEST_RESULTS.md](TEST_RESULTS.md)

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/v1/products/{productId}/stock` | yes | Stock level of a product |
| GET | `/v1/orders/{orderId}/status?email=` | yes | Status of an order; email must match the order |
| GET | `/health` | no | Health check |
| GET | `/openapi.json` | no | OpenAPI 3.0 spec (for importing tools into the agent) |

**Auth:** `Authorization: Bearer <API_KEY>` (or `X-API-Key: <API_KEY>`). The key is compared in
constant time. Auth is checked before parameter validation, so unauthenticated callers learn nothing.

**Validation:** product IDs `P` + 3 digits, order IDs `ORD-` + 4 digits (case-insensitive, trimmed),
email required and well-formed.

**Errors** always have the same shape, so the agent can branch on `code`:

```json
{ "error": { "code": "not_found", "message": "No product with ID P999.", "request_id": "…" } }
```

| HTTP | code | When |
|---|---|---|
| 400 | `invalid_parameter` | Malformed ID, missing or invalid email |
| 401 | `unauthorized` | Missing or wrong API key |
| 403 | `forbidden` | Email does not match the order (the API refuses) |
| 404 | `not_found` | Unknown product, order or route |
| 405 | `method_not_allowed` | Anything but GET |

Stock responses include `availability`: `in_stock`, `low_stock` (≤ 10 units) or `out_of_stock`.
Order responses never include the customer's email.

### Design notes
- **Why the email check?** A store agent talks to anyone. Without a second factor, anyone who
  guesses `ORD-1003` could read someone else's order. Requiring the customer's email is the usual
  "order lookup" pattern and gives a realistic refusal case (403) that the agent has to handle.
  Trade-off: 403 vs 404 reveals that an order ID exists, which is acceptable here because the
  response leaks no order data.
- **Errors written for an LLM:** messages say what was wrong and the expected format, so the agent
  can relay them or ask the customer to correct the input.
- **No dependencies:** only Node built-ins (`node:http`, `node:test`), so setup is `npm start`.
- Data is in memory (`src/data.js`); swapping in a database only touches `getStock`/`getOrderStatus`.

## Run locally

Requires Node.js 20+.

```bash
cp .env.example .env              # set API_KEY
API_KEY=dev-key npm start          # http://localhost:3000
npm test                           # 15 automated tests
curl -H "Authorization: Bearer dev-key" http://localhost:3000/v1/products/P001/stock
```

On Windows PowerShell: `$env:API_KEY="dev-key"; npm start`.

## Deploy (Vercel, free tier)

1. On vercel.com: **Add New → Project**, import this GitHub repo (no build settings needed;
   `vercel.json` routes every request to `api/index.js`).
2. Add environment variables `API_KEY` (a long random string) and `PUBLIC_URL`
   (optional; defaults to the request host), then deploy.
3. Check `https://<url>/health`.

Any Node host also works (Render, Railway, a VPS): run `node src/server.js`
with `API_KEY` and `PORT` set.

## Agent setup (Agentplace)

1. Sign up at Agentplace and create a new agent with the **Luna** model.
2. Paste the instructions from [agent/system-prompt.md](agent/system-prompt.md).
3. Add the API as tools — import `https://<url>/openapi.json`, or add two HTTP tools by hand:
   - `GET https://<url>/v1/products/{productId}/stock`
   - `GET https://<url>/v1/orders/{orderId}/status?email={email}`
   with header `Authorization: Bearer <API_KEY>`.
4. Run the conversations in [TEST_RESULTS.md](TEST_RESULTS.md) and record the replies.

## Sample data

| Product | Name | Qty | | Order | Email | Status |
|---|---|---|---|---|---|---|
| P001 | Wireless Mouse | 142 | | ORD-1001 | alice@example.com | delivered |
| P002 | Mechanical Keyboard | 37 | | ORD-1002 | bob@example.com | shipped |
| P003 | USB-C Hub | 0 | | ORD-1003 | carol@example.com | processing |
| P004 | 27" 4K Monitor | 8 | | ORD-1004 | dave@example.com | pending_payment |
| P005 | Laptop Stand | 64 | | ORD-1005 | erin@example.com | cancelled |
| P006 | Headphones | 3 | | ORD-1006 | frank@example.com | shipped |
| P007 | HD Webcam | 0 | | ORD-1007 | grace@example.com | delivered |
| P008 | Desk Lamp | 211 | | ORD-1008 | heidi@example.com | refunded |
| P009 | Portable SSD 1TB | 19 | | ORD-1009 | ivan@example.com | processing |
| P010 | Ergonomic Chair | 5 | | ORD-1010 | judy@example.com | out_for_delivery |

## Project layout

```
src/data.js        sample products and orders
src/app.js         routing, auth, validation, handlers
src/openapi.js     OpenAPI spec served at /openapi.json
src/server.js      entry point (Node server)
api/index.js       entry point for Vercel
test/api.test.js   automated tests (node --test)
agent/             agent instructions
TEST_RESULTS.md    API and agent test results
docs/screenshots/  agent replies from Agentplace Preview
```
