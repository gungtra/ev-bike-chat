// Stand-ins for tests: a client whose state a test sets, a model with prepared replies, and one tool result.

import type { ChatRequest, ChatResponse, ConnectionState, ProviderSession, ToolSource } from '@tensorpass/aiconnect';
import type { SearchResult } from '../../shared/bike';
import type { AiClient } from './connection/ai-client';

export class FakeClient implements AiClient {
  state: ConnectionState = { status: 'noWallet' };
  webAccounts: AiClient['webAccounts'] = ['openrouter'];
  installUrl = 'https://example.com/wallet';
  readonly calls: string[] = [];
  private readonly listeners = new Set<(state: ConnectionState) => void>();

  subscribe(listener: (state: ConnectionState) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  get watched(): boolean { return this.listeners.size > 0; }
  set(state: ConnectionState): void {
    this.state = state;
    this.listeners.forEach((listener) => listener(state));
  }
  async connect() { this.calls.push('connect'); }
  async disconnect() { this.calls.push('disconnect'); }
  async signIn(account: string) { this.calls.push(`signIn ${account}`); }
  cancelSignIn() { this.calls.push('cancel'); }
}

export type Reply = (request: ChatRequest) => ChatResponse | Promise<ChatResponse>;

export const says = (...pieces: string[]): Reply => ({ onText }) => {
  pieces.forEach((piece) => onText?.(piece));
  return { message: { role: 'assistant', content: pieces.join('') }, finishReason: 'stop', model: 'test' };
};

export const searches = (args: Record<string, unknown> = {}): Reply => () => ({
  message: { role: 'assistant', content: '', toolCalls: [{ id: 'call', name: 'find_bikes', arguments: args }] },
  finishReason: 'toolCalls',
  model: 'test',
});

/** Streams a piece, then waits until the visitor stops it. */
export const hangs = (piece: string): Reply => ({ onText, signal }) => {
  onText?.(piece);
  return new Promise((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)));
};

export function model(...replies: Reply[]) {
  const asked: ChatRequest[] = [];
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    chat: async (request) => {
      asked.push(request);
      return replies.shift()!(request);
    },
  };
  return { asked, session };
}

export const RESULT: SearchResult = {
  search: { maxPriceIdr: 32_000_000, minRangeKm: 80 },
  total: 1,
  bikes: [{
    id: 'a', name: 'Test Bike', rangeKm: 91, claimedRangeKm: 120, batteryKwh: 3.4, topSpeedKmh: 90, priceArea: 'Bali', maker: 'https://example.com/a',
    offers: [{ battery: 'rental', priceIdr: 18_300_000, rentIdrPerMonth: 200_000 }, { battery: 'included', priceIdr: 30_300_000 }],
  }],
};

export const tools = (answer: () => string = () => JSON.stringify(RESULT)): ToolSource => ({
  listTools: async () => [{ name: 'find_bikes', description: 'Find bikes', inputSchema: { type: 'object' } }],
  callTool: async () => answer(),
});
