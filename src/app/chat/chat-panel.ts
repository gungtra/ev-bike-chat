import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal, viewChildren } from '@angular/core';
import { Connection } from '../connection/connection';
import { BikeList } from './bike-list';
import { Chat } from './chat';

@Component({
  selector: 'app-chat-panel',
  imports: [BikeList],
  providers: [Chat],
  template: `
    @for (turn of chat.turns(); track turn.id) {
      <article>
        <h2 tabindex="-1" #heading>{{ turn.question }}</h2>
        @if (turn.answer) { <p class="answer">{{ turn.answer }}</p> }
        @if (turn.result; as result) { <app-bike-list [result]="result" /> }
        @if (turn.status === 'stopped') { <p class="quiet">This answer was stopped.</p> }
        @if (turn.status === 'failed') { <p class="error" role="alert">{{ turn.answer ? 'The answer broke off: ' : '' }}{{ turn.error }}</p> }
      </article>
    }
    <p class="quiet" role="status">{{ progress() }}</p>

    @if (connection.session() || chat.busy()) {
      <form (submit)="submit($event)">
        <label for="question">What do you need?</label>
        <div class="row">
          <input id="question" autocomplete="off" [value]="draft()" (input)="draft.set(box.value)" #box />
          <!-- One button for both, so the keyboard keeps its place when an answer starts or ends. -->
          <button [type]="chat.busy() ? 'button' : 'submit'" [class.main]="!chat.busy()" (click)="stopIfBusy()">
            {{ chat.busy() ? 'Stop' : 'Ask' }}
          </button>
        </div>
      </form>
      @if (!chat.turns().length) {
        <ul class="examples">
          @for (example of examples; track example) {
            <li><button type="button" (click)="askExample(example)">{{ example }}</button></li>
          }
        </ul>
      }
    }
  `,
  styleUrl: './chat-panel.css',
})
export class ChatPanel {
  protected readonly connection = inject(Connection);
  protected readonly chat = inject(Chat);
  private readonly headings = viewChildren<ElementRef<HTMLElement>>('heading');
  private readonly injector = inject(Injector);
  protected readonly draft = signal('');
  protected readonly examples = [
    'Under 32 million with the battery, at least 80 km',
    'The cheapest one if I rent the battery',
    'Which one goes the furthest?',
  ];

  /** Read aloud by screen readers. A failure has an alert of its own. */
  protected readonly progress = computed(() => {
    switch (this.chat.turns().at(-1)?.status) {
      case 'searching': return 'Searching the catalog…';
      case 'writing': return 'Writing…';
      case 'done': return 'Answer ready.';
      case 'stopped': return 'Stopped.';
      default: return '';
    }
  });

  /** A method, because Angular cancels the click, and with it the submit, when a handler returns false. */
  protected stopIfBusy(): void {
    if (this.chat.busy()) this.chat.stop();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.ask(this.draft());
  }

  /** The examples leave the page once used, so the keyboard moves to the question they became. */
  protected askExample(example: string): void {
    this.ask(example);
    afterNextRender(() => this.headings().at(-1)?.nativeElement.focus(), { injector: this.injector });
  }

  private ask(question: string): void {
    if (this.chat.busy() || !question.trim()) return;
    void this.chat.ask(question.trim());
    this.draft.set('');
  }
}
