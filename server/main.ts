import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';

const port = Number(process.env['PORT'] ?? 4310);
const page = fileURLToPath(new URL('../dist/ev-bike-chat/browser', import.meta.url));

// Local only. Behind a real host, add HTTPS and a rate limit for /api/mcp first.
createApp(page).listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
