import { createServer } from 'node:http';
import { createApp } from './app.js';

const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error('Set the API_KEY environment variable (see .env.example).');
  process.exit(1);
}

const port = Number(process.env.PORT) || 3000;
createServer(createApp({ apiKey, publicUrl: process.env.PUBLIC_URL })).listen(port, () => {
  console.log(`Store API listening on http://localhost:${port}`);
});
