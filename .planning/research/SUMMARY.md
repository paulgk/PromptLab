# Research Summary: PromptLab

**Synthesized:** 2026-05-12
**Sources:** STACK.md, FEATURES.md, ARCHITECTURE.md, PITFALLS.md

---

## Stack

PromptLab is a React 18 + Vite 5 + TypeScript SPA deployed as a static build to Vercel — no backend, no server functions, no persistence layer. The Anthropic SDK (`@anthropic-ai/sdk`) is called directly from the browser using `dangerouslyAllowBrowser: true`, which is not a security workaround but a documented acknowledgment that the API key lives in browser memory; it is acceptable here because the key is user-supplied at runtime and never bundled. Styling uses **Tailwind CSS v3** (not v4) because v4's Vite integration was still unstable through mid-2025 — the PostCSS + `tailwind.config.js` approach remains the correct path. A third non-obvious dependency is **`vite-plugin-node-polyfills`**, required at project init because the SDK references Node built-ins (`node:crypto`, `node:stream`, etc.) that Vite does not polyfill for browser targets by default; omitting it causes silent build-time warnings that become runtime crashes on the first API call. State management is `useState`/`useReducer` in `App` with no library — the app is one screen, one user, one session, and a state library would add indirection with zero benefit.

---

## Table Stakes Gaps

Features every prompt testing tool has that the current v1 spec is missing:

- **Keyboard shortcut (Cmd+Enter / Ctrl+Enter) to trigger Run** — universally expected by developers; omitting it causes immediate frustration
- **Clear / reset button** — users iterate constantly; a page reload to clear state is unacceptable
- **Temperature slider** — the single most-iterated parameter in prompt development; every playground exposes it; one controlled input wired to the API call
- **Error display** — API errors, rate limits, invalid key, network failure all need distinct, actionable surface area; silent failure is the worst possible UX for a developer tool
- **Markdown rendering in response** — LLMs output markdown constantly; raw `**bold**` text in the response panel looks broken; `react-markdown` adds this with minimal effort

---

## Differentiators

What makes PromptLab distinct from OpenAI Playground, Anthropic Console, and browser-based alternatives:

- **Structured per-run evaluation (1–5 score + freetext notes attached to each run)** — lightweight eval without an account; turns an ad-hoc session into a real evaluation artifact; rare in browser-only tools
- **Session history with full run snapshots** — inputs are captured at run time (not current editor state), so history is an accurate record of what was actually sent, not what the prompt looks like now
- **Export session as JSON** — frictionless, no-account data portability; lets developers take session data into notebooks, reports, or CI tooling without lock-in
- **Zero-signup, zero-backend, session-only** — no friction, no data left on a server, no account required; the entire session lives and dies with the tab

---

## Architecture at a Glance

**Component tree (single screen, no routing):**

```
App  (owns all session state)
├── ApiKeyBanner
├── Layout (two-column)
│   ├── PromptWorkspace  (left column)
│   │   ├── ModelSelector
│   │   ├── SystemPromptField
│   │   ├── UserMessageField
│   │   ├── RunButton
│   │   └── ResponsePanel
│   │       ├── ResponseText
│   │       ├── RunMetadata
│   │       ├── EvaluationForm
│   │       └── ResponseActions (copy button)
│   └── HistoryPanel  (right column)
│       ├── HistoryToolbar (export + run count)
│       └── HistoryList → HistoryItem[] → HistoryItemDetail
└── DarkModeToggle
```

**`Run`**** record state shape:**

```typescript
interface Run {
  id:           string                              // crypto.randomUUID()
  model:        "claude-sonnet-4-5" | "claude-haiku-4-5"
  systemPrompt: string
  userMessage:  string
  startedAt:    number                              // Date.now() before fetch
  completedAt:  number                              // Date.now() after response
  latencyMs:    number                              // completedAt - startedAt
  responseText: string
  inputTokens:  number
  outputTokens: number
  stopReason:   string
  score:        1 | 2 | 3 | 4 | 5 | null          // null = not yet scored
  notes:        string
  status:       "success" | "error"
  errorMessage: string | null
}
```

`App` owns `apiKey`, `draftPrompt`, `activeRunId`, `runState`, and `runs[]`. Props flow down; callbacks flow up. No context, no global store — the tree is shallow enough that prop drilling is the readable solution.

---

## Top Pitfalls to Avoid

1. **`vite-plugin-node-polyfills`**** missing at project init** — the SDK uses `node:crypto` and related builtins; Vite silently externalizes them, causing runtime crashes on the first API call; install and configure the plugin before writing any SDK code

2. **`dangerouslyAllowBrowser: true`**** omitted** — the SDK throws a hard runtime error in browser environments without this flag; instantiate the client in a factory function (`createClient(apiKey)`) that sets this flag, never at module scope

3. **API key in ****`.env`**** / ****`VITE_ANTHROPIC_API_KEY`** — Vite statically inlines `VITE_` prefixed vars into the bundle; a key stored this way ships in the public Vercel build and is trivially extractable; the key must only ever enter the app through the user-facing input field into React state

4. **Tailwind dark mode set to ****`'media'`**** instead of ****`'class'`** — the default Tailwind v3 dark mode strategy responds to OS preference, not a DOM class toggle; set `darkMode: 'class'` in `tailwind.config.js` at init or the dark mode toggle will have zero visual effect with no error

5. **Generic error catch with no error type differentiation** — the SDK exposes `AuthenticationError`, `RateLimitError`, `APIConnectionError`, and `APIStatusError`; a single `catch (err) { setError(err.message) }` produces useless messages; build the error classifier at first API integration, not as a retrofit

---

## Build Order

Phases derived from dependency order — each phase produces a working, runnable state:

| Phase | Name | Delivers | Key Risk |
| --- | --- | --- | --- |
| 1 | Shell + Infrastructure | Vite + React + TS + Tailwind scaffold; dark mode wired; two-column layout skeleton; `Run` type defined; `vite-plugin-node-polyfills` configured | Tailwind dark mode strategy wrong; polyfills missing |
| 2 | Input Surface | `ApiKeyBanner`, `ModelSelector`, `SystemPromptField`, `UserMessageField`, `RunButton` (stub); all wired to state; no async logic | No blockers; pure controlled components |
| 3 | API Integration + Response | Anthropic SDK connected; `useRun` logic; `ResponsePanel` + `RunMetadata`; error display with typed error classifier; loading states | `dangerouslyAllowBrowser` miss; `max_tokens` omitted; Node polyfill gaps surface here |
| 4 | History Panel | `HistoryPanel`, `HistoryList`, `HistoryItem` with expand/collapse; run count badge | Depends on Phase 3 `runs[]` being populated |
| 5 | Evaluation + Export | `EvaluationForm` (score + notes); score badge on history cards; JSON export with sanitized nulls; copy to clipboard | `undefined` silently dropped in JSON.stringify; ObjectURL memory leak |
| 6 | Polish + Table Stakes Gaps | Cmd+Enter shortcut; clear/reset button; temperature slider; markdown rendering; empty states; Vercel deploy | Streaming stale closure if streaming is added here |

---

## Open Questions

The following should be resolved before or during implementation — they are not blockers for starting Phase 1 but will affect specific phases:

1. **Tailwind v4 GA status** — if v4 reached stable release after August 2025, the PostCSS setup documented in STACK.md may be superseded by `@tailwindcss/vite`; verify before scaffolding

2. **`@anthropic-ai/sdk`**** streaming in the browser** — confirm `client.messages.stream()` works with browser fetch (the SDK ships separate browser/node entry points; verify Vite picks up the browser export before committing to streaming in Phase 6)

3. **Canonical model IDs** — `claude-sonnet-4-5` and `claude-haiku-4-5` are specified in PROJECT.md; verify these are current GA identifiers in the Anthropic API before wiring them into the model selector (model naming has changed between preview and GA historically)

4. **`max_tokens`**** as a UI control** — PITFALLS.md flags that low `max_tokens` silently truncates responses and `stop_reason: 'max_tokens'` is confusable with a complete response; decide at Phase 3 whether to expose this as a configurable field or hardcode a generous default (4096) with a visible `stop_reason` indicator

5. **Streaming vs. non-streaming for v1** — ARCHITECTURE.md recommends non-streaming `messages.create()` for v1 to reduce complexity; FEATURES.md lists streaming as an anti-feature for v1; confirm this decision is final before Phase 3 to avoid partial streaming infrastructure that complicates the stale closure problem

---

## Confidence Assessment

| Area | Confidence | Notes |
| --- | --- | --- |
| Stack | HIGH | React 18 + Vite 5 + Tailwind v3 combination is settled; `dangerouslyAllowBrowser` pattern well-documented; verify version numbers at scaffold time |
| Features / Table Stakes | HIGH | Based on well-documented, widely-used tools (OpenAI Playground, Anthropic Console, LangSmith); table stakes gaps are low-risk additions |
| Architecture | HIGH | Single-screen app with no routing; data flow is straightforward; `Run` record shape is fully specified with clear mutability rules |
| Pitfalls | HIGH (critical), MEDIUM (CORS) | Critical pitfalls 1–4 are reproduced across real projects; CORS behavior is empirically true but not formally documented by Anthropic — verify with a test call before finalizing "no backend" architecture |
| Overall | HIGH | This is a well-understood problem domain with a narrow, fully-specified scope |
