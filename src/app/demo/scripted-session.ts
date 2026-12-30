// Stands in for a model, so the page can be tried and tested without an AI account. It looks for a few words in the
// question. The rest is the real path: the same tool loop, MCP server, guard and page.

import type { ChatRequest, ChatResponse, ProviderSession } from '@tensorpass/aiconnect';
import type { BikeSearch, SearchResult } from '../../../shared/bike';
import { readSearchResult } from '../chat/search-result';

const LOOKS = /\b(shape|looks?|looking|style|stylish|design|colou?rs?|sporty|retro|cute|beautiful|variants?|bentuk|warna|desain|tampilan|keren|varian|tipe)\b/i;
const NO_LOOKS = 'I only know figures, so I cannot say anything about shape, looks or model variants.';

/** An answer that needs no search, or null when the question asks for bikes. */
export function answerDirectly(question: string): string | null {
  if (Object.keys(readWishes(question)).length) return null;
  if (LOOKS.test(question)) return `${NO_LOOKS} Ask me about price, range, battery size or top speed.`;
  if (/batter|baterai|kwh/i.test(question))
    return 'Battery size is given in kWh. A larger battery usually goes further, but weight and speed count too. Rented batteries lower the price and add a monthly cost.';
  if (/\brange|jarak/i.test(question))
    return 'Range is how far a bike goes on one charge. Daily use usually gives less than the maker claims: speed, load, hills and an older battery all shorten it.';
  if (/bike|motor|cheap|murah|price|harga|show|list/i.test(question)) return null;
  return 'I can help with price, range, battery size and top speed. Try a budget and how far you go in a day.';
}

export function readWishes(question: string): BikeSearch {
  const budget = /(\d+(?:[.,]\d+)?)\s*(?:million|juta|jt)/i.exec(question)?.[1];
  const range = /(\d+)\s*km/i.exec(question)?.[1];
  const rental = /\brent|sewa/i.test(question);
  return {
    ...(budget && { maxPriceIdr: Math.round(Number(budget.replace(',', '.')) * 1e6) }),
    ...(range && { minRangeKm: Number(range) }),
    ...(rental ? { battery: 'rental' as const } : /with (the|a) battery|battery included|termasuk baterai/i.test(question) && { battery: 'included' as const }),
    ...(/furthest|farthest|longest|terjauh/i.test(question) && { sort: 'range' as const }),
    ...(/(biggest|largest) batter|baterai (paling besar|terbesar)/i.test(question) && { sort: 'battery' as const }),
  };
}

export function describe({ search, bikes, total }: SearchResult): string {
  const [first, second] = bikes;
  if (!first) return 'Nothing in this small catalog fits all of that. Try a higher budget or a shorter range.';
  const reason = { range: 'has the longest range here', battery: `has the largest battery here, ${first.batteryKwh} kWh`, price: 'is the cheapest that fits' }[search.sort ?? 'price'];
  const next = second ? ` The ${second.name} is next.` : '';
  return `The ${first.name} ${reason}, with about ${first.rangeKm} km in daily use.${next}` +
    ` ${total === 1 ? 'It is the only match.' : `${total} bikes match.`} The ranges are estimates, so take a test ride on your own route.`;
}

const wait = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });

export function scriptedSession(pauseMs = 35): ProviderSession {
  let calls = 0;
  const reply = (content: string, more: Partial<ChatResponse> = {}): ChatResponse =>
    ({ message: { role: 'assistant', content }, finishReason: 'stop', model: 'scripted', ...more });

  const stream = async (answer: string, { onText, signal }: ChatRequest): Promise<ChatResponse> => {
    for (const word of answer.match(/\S+\s*/g) ?? []) {
      await wait(pauseMs, signal);
      onText?.(word);
    }
    return reply(answer);
  };

  return {
    providerId: 'scripted',
    model: 'scripted',
    async chat(request: ChatRequest): Promise<ChatResponse> {
      const last = request.messages.at(-1);
      const text = typeof last?.content === 'string' ? last.content : '';
      if (last?.role !== 'tool') {
        const direct = answerDirectly(text);
        if (direct) return stream(direct, request);
        const toolCalls = [{ id: `call_${++calls}`, name: 'find_bikes', arguments: { ...readWishes(text) } }];
        return reply('', { message: { role: 'assistant', content: '', toolCalls }, finishReason: 'toolCalls' });
      }
      // The guard wraps a tool result in an envelope, so the JSON is the part between the outer braces.
      const result = readSearchResult(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      const answer = result ? describe(result) : 'The search refused that. Try a budget of 1 million rupiah or more.';
      const asked = request.messages.filter((message) => message.role === 'user').at(-1)?.content;
      return stream(typeof asked === 'string' && LOOKS.test(asked) ? `${NO_LOOKS} ${answer}` : answer, request);
    },
  };
}
