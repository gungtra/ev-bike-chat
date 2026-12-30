import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import { appendAnswer, createChatGuard, finalAnswer, GuardStop, runConversation } from '@tensorpass/aiconnect';
import type { ChatMessage } from '@tensorpass/aiconnect';
import type { SearchResult } from '../../../shared/bike';
import { BIKE_TOOLS } from '../connection/ai-client';
import { Connection } from '../connection/connection';
import { readSearchResult } from './search-result';

const INSTRUCTIONS = `You help people choose an electric motorcycle in Indonesia.
You know figures only: price, range, battery capacity and top speed. You may also explain what those mean in general.
You do not know a bike's shape, looks, colours or model variants. If asked, say so in one sentence and never guess.
Call find_bikes before you name a bike, and again when the visitor changes a wish. Name only bikes and numbers it returned.
Prices are in rupiah: "30 juta" and "30 million" are 30000000. Say when a price leaves out the battery and what the monthly rent is.
Ranges are estimates, so never promise one. The page shows the bikes as a list under your answer: explain the choice, do not repeat the list.
Answer in the visitor's language, in plain text without Markdown, in at most 90 words.`;

const REPLACED = 'This answer was stopped by a safety check. Try asking in another way.';

/** One status for the life of a question, so the page cannot show two states at once. */
export type TurnStatus = 'searching' | 'writing' | 'done' | 'stopped' | 'failed';

const isRunning = (turn?: Turn): boolean => turn?.status === 'searching' || turn?.status === 'writing';
const START: ChatMessage[] = [{ role: 'system', content: INSTRUCTIONS }];

export interface Turn {
  id: number;
  question: string;
  answer: string;
  status: TurnStatus;
  /** The last search that worked. The list on the page is drawn from it, never from the model's words. */
  result: SearchResult | null;
  error: string;
}

/** The conversation. Provided by the chat panel, so it stops when the panel leaves the page. */
@Injectable()
export class Chat {
  private readonly connection = inject(Connection);
  private readonly tools = inject(BIKE_TOOLS);
  private readonly guard = createChatGuard({}, { foreignAddresses: 'text' });
  private transcript = START;
  private running: AbortController | null = null;

  private readonly allTurns = signal<Turn[]>([]);
  readonly turns = this.allTurns.asReadonly();
  readonly busy = computed(() => isRunning(this.turns().at(-1)));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
    // Leaving an account ends the answer still using it, and the next account does not get to read this conversation.
    effect(() => {
      if (this.connection.session()) return;
      this.stop();
      this.transcript = START;
    });
  }

  async ask(question: string): Promise<void> {
    const session = this.connection.session();
    if (!session || this.busy() || !question.trim()) return;

    const id = this.turns().length;
    this.allTurns.update((turns) => [...turns, { id, question, answer: '', status: 'searching', result: null, error: '' }]);
    const asked: ChatMessage = { role: 'user', content: question };
    const { signal: stopped } = (this.running = new AbortController());
    let newStep = false;

    try {
      const added = await runConversation({
        session,
        tools: this.tools,
        guard: this.guard,
        signal: stopped,
        messages: [...this.transcript, asked],
        onText: (piece) => {
          this.change(id, (turn) => ({ answer: appendAnswer(turn.answer, piece, newStep), status: 'writing' }));
          newStep = false;
        },
        onToolCall: () => {
          newStep = true;
          this.change(id, () => ({ status: 'searching' }));
        },
        onToolResult: (_call, text) => {
          const result = readSearchResult(text);
          if (result) this.change(id, () => ({ result }));
        },
      });
      // Some accounts end a stopped answer with the text so far instead of an error.
      stopped.throwIfAborted();
      this.transcript = [...this.transcript, asked, ...added];
      // An account that does not stream gives its last answer only here, even when it wrote something before the search.
      const last = finalAnswer(added)?.content ?? '';
      this.change(id, (turn) => ({
        answer: !turn.answer || newStep ? appendAnswer(turn.answer, last, newStep) : turn.answer,
        status: 'done',
      }));
    } catch (error) {
      // A question that did not finish stays out of the transcript: the next one starts from the last whole exchange.
      if (error instanceof GuardStop) this.change(id, () => ({ status: 'failed', answer: '', result: null, error: REPLACED }));
      else if (stopped.aborted) this.change(id, () => ({ status: 'stopped' }));
      else this.change(id, () => ({ status: 'failed', error: error instanceof Error ? error.message : String(error) }));
    }
  }

  stop(): void {
    this.running?.abort();
  }

  /** A turn that has ended stays as it is, even if an account sends a few more words. */
  private change(id: number, next: (turn: Turn) => Partial<Turn>): void {
    this.allTurns.update((turns) =>
      turns.map((turn) => (turn.id === id && isRunning(turn) ? { ...turn, ...next(turn) } : turn)),
    );
  }
}
