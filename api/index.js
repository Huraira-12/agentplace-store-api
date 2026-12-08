// Vercel entry point: every request is rewritten here (see vercel.json).
import { createApp } from '../src/app.js';

const apiKey = process.env.API_KEY;
const app = apiKey ? createApp({ apiKey, publicUrl: process.env.PUBLIC_URL }) : null;

export default function handler(req, res) {
  if (!app) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: { code: 'internal_error', message: 'API_KEY is not configured.' } }));
  }
  return app(req, res);
}
