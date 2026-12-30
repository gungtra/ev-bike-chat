import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { McpToolSource } from '@tensorpass/aiconnect';
import type { SearchResult } from '../shared/bike.ts';
import { createApp } from './app.ts';
import { CATALOG } from './catalog.ts';
import { searchBikes } from './search.ts';

const names = (result: SearchResult): string[] => result.bikes.map((bike) => bike.name);

test('a budget hides the offers above it, not only the bikes', () => {
  const { bikes } = searchBikes(CATALOG, { maxPriceIdr: 20_000_000 });
  assert.deepEqual(bikes.map((bike) => bike.id), ['polytron-fox-350', 'alva-n3']);
  assert.ok(bikes.every((bike) => bike.offers.length === 1 && bike.offers[0]?.battery === 'rental'));
});

test('budget, range and battery work together, cheapest first', () => {
  const result = searchBikes(CATALOG, { maxPriceIdr: 32_000_000, minRangeKm: 80, battery: 'included' });
  assert.deepEqual(names(result), ['United TX3000', 'Indomobil Tyranno', 'Yadea GT80', 'Polytron Fox-350', 'ALVA N3 Next Gen']);
});

test('sorting by range breaks a tie by price', () => {
  const tied = CATALOG.filter((bike) => bike.rangeKm === 45);
  assert.deepEqual(names(searchBikes(tied, { sort: 'range' })), ['Gesits Raya', 'Honda ICON e:']);
});

test('sorting by battery puts the largest first', () => {
  assert.deepEqual(names(searchBikes(CATALOG, { sort: 'battery' })).slice(0, 2), ['Yadea GT80', 'Savart S-1P']);
});

test('the total counts the bikes that the cut left out', () => {
  const result = searchBikes(CATALOG, { sort: 'range' });
  assert.deepEqual(names(result), ['MAKA Cavalry', 'Polytron Fox-350', 'ALVA N3 Next Gen', 'Yadea GT80', 'Wedison Victory']);
  assert.equal(result.total, CATALOG.length);
});

test('the catalog is sound: unique ids, rent on rentals only, range below the claim', () => {
  assert.equal(new Set(CATALOG.map((bike) => bike.id)).size, CATALOG.length);
  for (const bike of CATALOG) {
    assert.ok(bike.rangeKm <= bike.claimedRangeKm, bike.id);
    for (const offer of bike.offers) assert.equal(offer.battery === 'rental', offer.rentIdrPerMonth !== undefined, bike.id);
  }
});

// Over real HTTP, with the same tool client the page uses.
const folder = mkdtempSync(join(tmpdir(), 'ev-bike-chat-'));
writeFileSync(join(folder, 'index.html'), '<h1>page</h1>');
const app = createApp(folder);
let origin = '';
before(async () => {
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  origin = `http://127.0.0.1:${(app.address() as AddressInfo).port}`;
});
after(() => {
  app.close();
  app.closeAllConnections();
  rmSync(folder, { recursive: true });
});

test('the model is offered one read-only tool and gets JSON back', async () => {
  const tools = new McpToolSource(`${origin}/api/mcp`);
  const [tool, ...others] = await tools.listTools();
  assert.equal(tool?.name, 'find_bikes');
  assert.equal(tool?.annotations?.readOnlyHint, true);
  assert.equal(others.length, 0);
  const result = JSON.parse((await tools.callTool('find_bikes', { minRangeKm: 118 })) as string) as SearchResult;
  assert.deepEqual(names(result), ['MAKA Cavalry']);
});

test('30 for 30 million comes back as an error that shows the right form', async () => {
  const result = (await new McpToolSource(`${origin}/api/mcp`).callTool('find_bikes', { maxPriceIdr: 30 })) as string;
  assert.match(result, /^Tool error: /);
  assert.match(result, /1000000/);
});

test('the built page holds no inline script, which its policy would block', { skip: !existsSync('dist/ev-bike-chat/browser') }, () => {
  const html = readFileSync('dist/ev-bike-chat/browser/index.html', 'utf8');
  assert.doesNotMatch(html, /onload=|<script(?![^>]*\bsrc=)/);
});

test('the page is served with its policy, and no path leaves the folder', async () => {
  const page = await fetch(origin);
  assert.equal(await page.text(), '<h1>page</h1>');
  rmSync(join(folder, 'index.html'));
  assert.equal((await fetch(origin)).status, 200, 'a new build does not break the running server');
  assert.match(page.headers.get('content-security-policy') ?? '', /connect-src 'self' https:\/\/openrouter\.ai ws:\/\/127\.0\.0\.1:\d+/);
  assert.equal((await fetch(`${origin}/..%2f..%2fpackage.json`)).status, 404);
  assert.equal((await fetch(`${origin}/api/mcp`)).status, 405);
});
