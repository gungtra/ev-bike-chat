import { Component } from '@angular/core';
import { ChatPanel } from './chat/chat-panel';
import { ConnectPanel } from './connection/connect-panel';

@Component({
  selector: 'app-root',
  imports: [ChatPanel, ConnectPanel],
  template: `
    <header>
      <h1>Which electric motorcycle fits your ride?</h1>
      <p>Ask about price, range, battery size or top speed. The answer comes from a sample of 12 bikes sold in Indonesia.</p>
      <p class="limit">It knows figures only, not a bike’s shape, looks or model variants.</p>
    </header>
    <main>
      <app-connect-panel />
      <app-chat-panel />
    </main>
    <footer>
      <p>Sample data. Prices were collected in 2026 and may have changed: check with the maker. Not affiliated with any brand shown.</p>
    </footer>
  `,
})
export class App {}
