// The catalog as an MCP server with one read-only tool. Each POST gets its own server and transport, so nothing is
// kept between requests and the handler also fits a serverless host.

import type { IncomingMessage, ServerResponse } from 'node:http';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { CATALOG } from './catalog.ts';
import { MAX_RESULTS, searchBikes } from './search.ts';

function createBikeServer(): McpServer {
  const server = new McpServer({ name: 'ev-bikes', version: '0.1.0' });
  server.registerTool(
    'find_bikes',
    {
      title: 'Find electric motorcycles',
      description:
        `Search a small catalog of electric motorcycles sold in Indonesia. Returns at most ${MAX_RESULTS} bikes and the total. ` +
        'Every filter is optional. A "rental" price leaves out the battery, which then costs rentIdrPerMonth. It holds figures only: nothing about shape, looks, colours or model variants.',
      inputSchema: {
        // The lower bound turns "30" for 30 million into an error the model can read and correct.
        maxPriceIdr: z.number().int().min(1_000_000).optional().describe('Highest price in full rupiah: 30 million (30 juta) is 30000000.'),
        minRangeKm: z.number().min(0).max(500).optional().describe('Lowest range in daily use, in km on one charge.'),
        battery: z.enum(['included', 'rental']).optional().describe('How the battery is paid for. Leave out to see both.'),
        sort: z.enum(['price', 'range', 'battery']).optional().describe('Cheapest first (default), longest range first or largest battery first.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (search) => ({ content: [{ type: 'text', text: JSON.stringify(searchBikes(CATALOG, search)) }] }),
  );
  return server;
}

export async function handleMcp(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST' }).end();
    return;
  }
  const server = createBikeServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  response.on('close', () => void server.close());
  await server.connect(transport);
  await transport.handleRequest(request, response);
}
