# EV bike chat

A small Angular app that helps someone choose an electric motorcycle in Indonesia. The visitor asks in their own words, and a model on **the visitor's own AI account** searches the catalog through an MCP tool. The answer streams into the page, with the matching bikes under it.

It answers from figures only: price, range, battery size and top speed. It does not know a bike's shape, looks or model variants, and the page says so at the top.

**The code and the tests were written by Claude Code**, an AI coding agent, not typed by me. [How AI helped](#how-ai-helped) says who did what.

Built with Angular 22, [AI Connect](https://github.com/tensorpass/aiconnect) and the MCP TypeScript SDK.

<img src="docs/answer-phone.png" width="300" alt="A question for a bike under 32 million rupiah with at least 80 km of range, a short answer, and five bikes with their range, battery and price. A line on each bar marks the 80 km asked for.">

## Run it

You need Node.js 22.22.3 or later in the 22 line.

```bash
npm install
npm start
```

Open http://localhost:4310 and choose **Try the demo without an account**. In the demo a small script stands in for the model: it looks for a few words and answers with fixed sentences. Everything else is the real path: the tool loop, the MCP server and the page. To ask a real model, connect AI Wallet or sign in with OpenRouter.

`npm test` checks types and runs the server and page tests. No test needs an AI account.

For live reload, run `npm run dev:tools` and `npm run dev` in two terminals and open http://localhost:4200.

## How a question travels

1. `ChatPanel` hands the question to `Chat`, which calls AI Connect's `runConversation`.
2. The model picks filters and calls `find_bikes`. The page sends that call to `/api/mcp` on its own server.
3. The server checks the filters, searches the catalog and returns JSON.
4. The page draws the bikes from that JSON, and the model writes a short explanation.

| Path | What it holds |
|---|---|
| `server/search.ts`, `server/catalog.ts` | The search and the sample data, with no protocol in them |
| `server/mcp.ts`, `server/app.ts` | The MCP tool, and the server for the page and the tool |
| `src/app/connection/` | AI Connect's state as signals, and the connect buttons |
| `src/app/chat/` | The conversation, the question box and the list of bikes |
| `src/app/demo/` | The scripted stand-in for a model |

## Decisions

- **Numbers come from the tool, not from the model.** Prices and ranges in the list are drawn from the tool result. The model can still write a wrong number in its text, but the list beside it stays right. A test covers this.
- **Every price says whether the battery is included.** A bike can look 12 million rupiah cheaper only because its battery is rented. Without a wish about the battery, both kinds are listed, each with its label.
- **Errors a model can fix.** A model may send `30` for 30 million. The tool refuses anything under 1,000,000 and says so, and the model can try again.
- **One status for each question** (`searching`, `writing`, `done`, `stopped`, `failed`), so the page cannot show two states at once. A stopped or failed question stays out of the next request, and a conversation is not passed on to the next account.
- **No site key.** Without one, AI Connect 0.1.30 sends no page or visitor events to TensorPass. The cost is that visitors get no free answers and cannot sign in with TensorPass.
- **A strict Content Security Policy.** The page may contact its own server, OpenRouter and the wallet app on the same device. Angular's inlined critical CSS needs an inline script, so that option is off.

## Limits

- The catalog is a sample of 12 bikes. Prices were collected in 2026 and will go stale. Ranges are estimates below the makers' claims.
- The app has not been tried with a real AI account yet, only with scripted models.
- The server listens on this machine only. Before hosting it, add HTTPS and a rate limit for `/api/mcp`.
- After an OpenRouter sign-in, AI Connect keeps that key in the browser's `localStorage`.
- On the first question the console shows a 400 and a 405 from `/api/mcp`. The MCP client first tries a newer protocol, then an event stream, and this server offers neither.
- The AI Connect SDK makes up a large part of the 188 kB (compressed) first load.

## How AI helped

Claude Code wrote all of the code, the tests and this README. I chose the idea and the limits, asked for the changes, and supplied the bike data from my own comparison site. Gemini and ChatGPT gave second opinions, and each point was checked against the code before it was used.

Not affiliated with TensorPass or any motorcycle brand.

## License

[MIT](LICENSE). Brand names belong to their owners and are used only to name the bikes.
