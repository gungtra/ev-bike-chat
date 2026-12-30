import { InjectionToken } from '@angular/core';
import { AiConnect, McpToolSource } from '@tensorpass/aiconnect';
import type { ToolSource } from '@tensorpass/aiconnect';

/** The part of AI Connect's client this page uses, so a test can stand in for it with a plain object. */
export type AiClient = Pick<
  AiConnect,
  'state' | 'subscribe' | 'connect' | 'disconnect' | 'signIn' | 'cancelSignIn' | 'webAccounts' | 'installUrl'
>;

// Built without a site key on purpose: the page then reports nothing to TensorPass and offers no free answers.
export const AI_CLIENT = new InjectionToken<AiClient>('AI_CLIENT', {
  providedIn: 'root',
  factory: () => new AiConnect(),
});

/** One source for the whole page: it keeps its MCP connection from one question to the next. */
export const BIKE_TOOLS = new InjectionToken<ToolSource>('BIKE_TOOLS', {
  providedIn: 'root',
  factory: () => new McpToolSource('/api/mcp', 'EV bike chat'),
});
