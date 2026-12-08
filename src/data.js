// Sample data. In-memory on purpose: the task is about the API contract, not storage.

export const products = [
  { id: 'P001', name: 'Wireless Mouse', sku: 'WM-100', price: 24.99, quantity: 142 },
  { id: 'P002', name: 'Mechanical Keyboard', sku: 'MK-200', price: 89.0, quantity: 37 },
  { id: 'P003', name: 'USB-C Hub (7-in-1)', sku: 'UH-300', price: 45.5, quantity: 0 },
  { id: 'P004', name: '27" 4K Monitor', sku: 'MN-400', price: 329.0, quantity: 8 },
  { id: 'P005', name: 'Laptop Stand', sku: 'LS-500', price: 39.99, quantity: 64 },
  { id: 'P006', name: 'Noise-Cancelling Headphones', sku: 'HP-600', price: 199.0, quantity: 3 },
  { id: 'P007', name: 'HD Webcam', sku: 'WC-700', price: 59.0, quantity: 0 },
  { id: 'P008', name: 'Desk Lamp (LED)', sku: 'DL-800', price: 29.0, quantity: 211 },
  { id: 'P009', name: 'Portable SSD 1TB', sku: 'SD-900', price: 109.0, quantity: 19 },
  { id: 'P010', name: 'Ergonomic Chair', sku: 'EC-1000', price: 279.0, quantity: 5 },
];

// Customer emails are used to verify that the caller may see an order.
export const orders = [
  { id: 'ORD-1001', email: 'alice@example.com', status: 'delivered', items: ['P001', 'P005'], total: 64.98, updated_at: '2026-11-20T10:15:00Z', tracking: 'TRK10001' },
  { id: 'ORD-1002', email: 'bob@example.com', status: 'shipped', items: ['P004'], total: 329.0, updated_at: '2026-12-05T08:30:00Z', tracking: 'TRK10002' },
  { id: 'ORD-1003', email: 'carol@example.com', status: 'processing', items: ['P002', 'P008'], total: 118.0, updated_at: '2026-12-07T14:02:00Z', tracking: null },
  { id: 'ORD-1004', email: 'dave@example.com', status: 'pending_payment', items: ['P010'], total: 279.0, updated_at: '2026-12-07T19:45:00Z', tracking: null },
  { id: 'ORD-1005', email: 'erin@example.com', status: 'cancelled', items: ['P006'], total: 199.0, updated_at: '2026-12-01T11:00:00Z', tracking: null },
  { id: 'ORD-1006', email: 'frank@example.com', status: 'shipped', items: ['P009', 'P001'], total: 133.99, updated_at: '2026-12-06T16:20:00Z', tracking: 'TRK10006' },
  { id: 'ORD-1007', email: 'grace@example.com', status: 'delivered', items: ['P008'], total: 29.0, updated_at: '2026-11-28T09:10:00Z', tracking: 'TRK10007' },
  { id: 'ORD-1008', email: 'heidi@example.com', status: 'refunded', items: ['P007'], total: 59.0, updated_at: '2026-11-30T13:40:00Z', tracking: null },
  { id: 'ORD-1009', email: 'ivan@example.com', status: 'processing', items: ['P003'], total: 45.5, updated_at: '2026-12-08T07:55:00Z', tracking: null },
  { id: 'ORD-1010', email: 'judy@example.com', status: 'out_for_delivery', items: ['P002'], total: 89.0, updated_at: '2026-12-08T06:00:00Z', tracking: 'TRK10010' },
];

export const LOW_STOCK_THRESHOLD = 10;
