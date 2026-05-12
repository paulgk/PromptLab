# State: PromptLab

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-12)

**Core value:** A developer can run the same prompt against any number of LLMs simultaneously, score each response independently, and export the full comparison session as JSON — entirely in the browser.
**Current focus:** Phase 1 — Shell + Infrastructure

## Current Phase

Phase: 1
Status: Not started
Plan: None yet

## Phase History

(none)

## Performance Metrics

- Phases completed: 0 / 6
- Requirements delivered: 0 / 24
- Plans executed: 0

## Accumulated Context

### Key Decisions

| Decision | Rationale |
|----------|-----------|
| N-panel dynamic comparison (starts at 2, add/remove at any time) | User finalized scope: panels are dynamic, not fixed; at least 1 panel must always remain |
| Run record uses `panels: PanelResult[]` array, not fixed panelA/panelB fields | N is dynamic at runtime; fixed fields would break for 1 or 3+ panels |
| `Promise.all` for simultaneous execution across all N panels | All panels fire at the same instant; a slow panel does not delay a fast one |
| Three providers in v1 (Anthropic, OpenAI, Google) | Covers the major LLMs without over-indexing on one vendor |
| Session-only state (no localStorage) | No persistence in v1; ephemeral by design; deferred to v2 |
| Direct browser to provider API calls (no proxy) | All three SDKs support browser mode; no backend needed |
| Non-streaming responses for v1 | Simpler implementation; avoids stale-closure complexity with dynamic panel state |
| Tailwind CSS v3 with PostCSS | v4 Vite integration was unstable through mid-2025; use `tailwind.config.js` approach |
| `darkMode: 'class'` in tailwind config | Required for DOM-class-driven toggle; `'media'` strategy ignores the class entirely |
| `vite-plugin-node-polyfills` configured at scaffold time | `@anthropic-ai/sdk` uses `node:crypto`, `node:stream`; must be in place before any SDK code; all three provider packages need verification |
| `dangerouslyAllowBrowser: true` on Anthropic SDK client | Hard runtime error without this flag; instantiate client in a factory function, never at module scope |
| One API key per provider in separate labeled fields | Anthropic, OpenAI, and Google each get their own field; only keys for providers currently in use are required |
| Temperature slider deferred to Phase 6 | Table-stakes polish; does not block core API integration in Phase 3 |

### Critical Pitfalls (from research)

1. `vite-plugin-node-polyfills` must be installed at project init — SDK crashes at first API call without it; verify all three provider packages need it before scaffolding
2. `dangerouslyAllowBrowser: true` must be set on Anthropic SDK client instantiation — hard runtime error otherwise; create client in a factory function, not at module scope
3. API key must never appear in `.env` / `VITE_` prefix — Vite inlines these into the public bundle; keys must only enter the app through user-facing input fields into React state
4. `darkMode: 'class'` must be set in `tailwind.config.js` — the `'media'` default defeats manual toggle with no error message
5. Generic error catch with no type differentiation — each provider SDK exposes typed errors (auth, rate limit, network, generic); build the error classifier at Phase 3 integration time, not as a retrofit
6. `JSON.stringify` silently drops `undefined` values — scores not yet set must be stored as `null`, not `undefined`, or they vanish from the export

### Open Questions

1. Tailwind v4 GA status — if v4 reached stable release after August 2025, the PostCSS setup may be superseded by `@tailwindcss/vite`; verify before scaffolding
2. Canonical model IDs — verify `claude-sonnet-4-5`, `claude-haiku-4-5`, `gpt-4o`, `gpt-4o-mini`, `gemini-1.5-pro`, `gemini-1.5-flash` are current GA identifiers before wiring into model selectors
3. `max_tokens` exposure — decide at Phase 3: configurable field or hardcoded generous default (e.g. 4096) with a visible `stop_reason` indicator
4. `openai` and `@google/generative-ai` polyfill needs — confirm whether these two packages require `vite-plugin-node-polyfills` in addition to the Anthropic SDK
5. CORS confirmation for all three providers — empirically true that all three allow browser-direct calls, but not formally documented for all; verify with a test call before finalizing no-backend architecture

### Todos

(none yet)

### Blockers

(none)

## Session Continuity

Last agent: gsd-roadmapper
Last action: Rebuilt ROADMAP.md and STATE.md for N-panel dynamic comparison; updated REQUIREMENTS.md traceability; all 24 v1 requirements mapped across 6 phases
Next action: Run `/gsd:plan-phase 1` to plan Phase 1 — Shell + Infrastructure
