// One Node server for the built page and its tools, so the browser needs no CORS rules.

import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { LOCAL_CONNECT_SOURCES } from '@tensorpass/aiconnect/local-connection';
import { handleMcp } from './mcp.ts';

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

// The page talks to its own server, to OpenRouter once a visitor signs in there, and to the wallet app on an Android
// phone, which listens on the phone itself. Nothing else.
const HEADERS = {
  'Content-Security-Policy':
    `default-src 'self'; script-src 'self'; connect-src 'self' https://openrouter.ai ${LOCAL_CONNECT_SOURCES.join(' ')}; ` +
    "style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
};

// Read once at start: a request can only name a file from this list, so no path can leave the folder, and a new build
// cannot take a file away under a running server.
function readPage(folder: string): Map<string, { type: string; body: Buffer }> {
  if (!existsSync(folder)) return new Map();
  return new Map(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((file) => [
        `/${relative(folder, file).split(sep).join('/')}`,
        { type: TYPES[extname(file)] ?? 'application/octet-stream', body: readFileSync(file) },
      ]),
  );
}

export function createApp(folder: string): Server {
  const files = readPage(folder);
  return createServer((request, response) => {
    const [path = '/'] = (request.url ?? '/').split('?');
    if (path === '/api/mcp') {
      handleMcp(request, response).catch((error: unknown) => {
        console.error(error);
        if (!response.headersSent) response.writeHead(500);
        response.end();
      });
      return;
    }
    const file = files.get(path === '/' ? '/index.html' : path);
    if (!file || (request.method !== 'GET' && request.method !== 'HEAD')) {
      response.writeHead(404, HEADERS).end('Not found');
      return;
    }
    response.writeHead(200, { ...HEADERS, 'Content-Type': file.type });
    response.end(request.method === 'HEAD' ? undefined : file.body);
  });
}
