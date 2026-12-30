import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { answeringState } from '@tensorpass/aiconnect';
import type { ProviderSession } from '@tensorpass/aiconnect';
import { AI_CLIENT } from './ai-client';

/** Who answers: the visitor's own AI account, or the scripted demo. Turns the client's callback into signals. */
@Service()
export class Connection {
  readonly client = inject(AI_CLIENT);
  private readonly clientState = signal(this.client.state);
  private readonly demo = signal<ProviderSession | null>(null);

  readonly state = this.clientState.asReadonly();
  readonly isDemo = computed(() => this.demo() !== null);
  readonly session = computed(() => this.demo() ?? answeringState(this.state())?.session ?? null);

  constructor() {
    inject(DestroyRef).onDestroy(this.client.subscribe((state) => this.clientState.set(state)));
  }

  /** Loaded on request, so the demo costs nothing to a visitor who connects an account. */
  async startDemo(): Promise<void> {
    const { scriptedSession } = await import('../demo/scripted-session');
    this.demo.set(scriptedSession());
  }

  async leave(): Promise<void> {
    if (this.isDemo()) this.demo.set(null);
    else await this.client.disconnect();
  }
}
