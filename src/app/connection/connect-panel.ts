import { afterNextRender, Component, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { WEB_ACCOUNT_NAMES } from '@tensorpass/aiconnect';
import type { WebAccountId } from '@tensorpass/aiconnect';
import { Connection } from './connection';

@Component({
  selector: 'app-connect-panel',
  template: `
    <section tabindex="-1" aria-label="Your AI account" #panel>
    <div role="status">
      @let state = connection.state();
      @if (connection.isDemo()) {
        <p><strong>Scripted demo.</strong> No AI is running: a small script reads your question and answers from fixed sentences. The search is real.</p>
      } @else {
        @switch (state.status) {
          @case ('checking') { <p>Looking for AI Wallet…</p> }
          @case ('connecting') { <p>Approve this site in the AI Wallet window.</p> }
          @case ('signingIn') { <p>Finish signing in to {{ names[state.account] }} in its window.</p> }
          @case ('connected') { <p>Answers come from your <strong>{{ state.providerName }}</strong> account.</p> }
          @case ('error') { <p>Could not connect: {{ state.message }}</p> }
          @default {
            <p>Connect your own AI account to ask. Your questions go to that account.</p>
            @if (state.status === 'noWallet' && state.signInFailure) {
              <p>The sign-in did not go through: {{ state.signInFailure.message }}</p>
            }
          }
        }
      }
    </div>
    <div class="actions">
      @if (connection.session()) {
        <button type="button" (click)="run(leave)">{{ connection.isDemo() ? 'Leave the demo' : 'Disconnect' }}</button>
      } @else {
        @switch (state.status) {
          @case ('signingIn') { <button type="button" (click)="run(cancel)">Cancel</button> }
          @case ('noWallet') {
            @for (account of client.webAccounts; track account) {
              <button type="button" class="main" (click)="signIn(account)">Continue with {{ names[account] }}</button>
            }
            <a [href]="client.installUrl" target="_blank" rel="noreferrer">Get AI Wallet</a>
          }
          @case ('disconnected') { <button type="button" class="main" (click)="run(connect)">Connect AI Wallet</button> }
          @case ('error') { <button type="button" class="main" (click)="run(connect)">Try again</button> }
        }
        <button type="button" (click)="run(startDemo)">Try the demo without an account</button>
      }
    </div>
    </section>
  `,
})
export class ConnectPanel {
  protected readonly connection = inject(Connection);
  protected readonly client = this.connection.client;
  protected readonly names = WEB_ACCOUNT_NAMES;
  protected readonly startDemo = () => this.connection.startDemo();
  protected readonly leave = () => this.connection.leave();
  protected readonly connect = () => this.client.connect();
  protected readonly cancel = () => this.client.cancelSignIn();
  protected signIn(account: WebAccountId): void {
    void this.run(() => this.client.signIn(account));
  }

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);

  /** Runs a button's action. That button then leaves the page, so the keyboard continues from the panel. */
  protected async run(action: () => void | Promise<void>): Promise<void> {
    const running = action();
    this.focusPanel();
    await running;
    this.focusPanel();
  }

  private focusPanel(): void {
    afterNextRender(
      () => {
        if (document.activeElement === document.body) this.panel().nativeElement.focus();
      },
      { injector: this.injector },
    );
  }
}
