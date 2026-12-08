// OpenAPI 3.0 description, served at /openapi.json so an agent platform can import the tools.

const error = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

export function buildOpenApi(serverUrl) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Store API',
      version: '1.0.0',
      description: 'Read-only store API: product stock levels and order status. All /v1 endpoints need an API key.',
    },
    servers: [{ url: serverUrl }],
    security: [{ bearerAuth: [] }],
    paths: {
      '/v1/products/{productId}/stock': {
        get: {
          operationId: 'getProductStock',
          summary: 'Get the stock level of a product',
          description: 'Returns how many units of a product are in stock and whether it is in stock, low on stock or out of stock.',
          parameters: [{
            name: 'productId', in: 'path', required: true,
            description: 'Product ID: "P" followed by three digits, e.g. P001.',
            schema: { type: 'string', pattern: '^[Pp]\\d{3}$', example: 'P001' },
          }],
          responses: {
            200: { description: 'Stock level', content: { 'application/json': { schema: { $ref: '#/components/schemas/Stock' } } } },
            400: error('The product ID is malformed'),
            401: error('Missing or invalid API key'),
            404: error('No product with this ID'),
          },
        },
      },
      '/v1/orders/{orderId}/status': {
        get: {
          operationId: 'getOrderStatus',
          summary: 'Get the status of an order',
          description: 'Returns the status of an order. The customer email must match the order, otherwise the API refuses with 403.',
          parameters: [
            {
              name: 'orderId', in: 'path', required: true,
              description: 'Order ID: "ORD-" followed by four digits, e.g. ORD-1001.',
              schema: { type: 'string', pattern: '^[Oo][Rr][Dd]-\\d{4}$', example: 'ORD-1001' },
            },
            {
              name: 'email', in: 'query', required: true,
              description: 'Email address of the customer who placed the order.',
              schema: { type: 'string', format: 'email', example: 'alice@example.com' },
            },
          ],
          responses: {
            200: { description: 'Order status', content: { 'application/json': { schema: { $ref: '#/components/schemas/OrderStatus' } } } },
            400: error('The order ID or email is malformed or missing'),
            401: error('Missing or invalid API key'),
            403: error('The email does not match the order'),
            404: error('No order with this ID'),
          },
        },
      },
    },
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
      schemas: {
        Stock: {
          type: 'object',
          properties: {
            product_id: { type: 'string' },
            name: { type: 'string' },
            sku: { type: 'string' },
            price: { type: 'number' },
            quantity: { type: 'integer' },
            availability: { type: 'string', enum: ['in_stock', 'low_stock', 'out_of_stock'] },
          },
        },
        OrderStatus: {
          type: 'object',
          properties: {
            order_id: { type: 'string' },
            status: { type: 'string', enum: ['pending_payment', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'] },
            status_description: { type: 'string' },
            items: { type: 'array', items: { type: 'object', properties: { product_id: { type: 'string' }, name: { type: 'string' } } } },
            total: { type: 'number' },
            tracking_number: { type: 'string', nullable: true },
            last_updated: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['invalid_parameter', 'unauthorized', 'forbidden', 'not_found', 'method_not_allowed', 'internal_error'] },
                message: { type: 'string' },
                request_id: { type: 'string' },
              },
            },
          },
        },
      },
    },
  };
}
