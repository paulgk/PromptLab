# State: PromptLab

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-12)

**Core value:** A developer can run the same prompt against two different LLMs side by side, score each response, and export the comparison session as JSON — entirely in the browser.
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
| Two-panel side-by-side comparison as core UI | User changed scope from single-panel to two-panel; both panels share inputs, each has its own model selector |
| Three providers in v1 (Anthropic, OpenAI, Google) | Covers the major LLMs without over-indexing on one vendor |
| Session-only state | No localStorage in v1; ephemeral by design |
| Direct browser → provider API calls (no proxy) | All three SDKs support `dangerouslyAllowBrowser: true` / browser mode; no backend needed |
| Non-streaming responses | Simpler for v1; avoids stale closure complexity |
| Tailwind CSS v3 with PostCSS | v4 Vite integration was unstable; use `tailwind.config.js` approach |
| `darkMode: 'class'` in tailwind config | Required for manual toggle; `'media'` strategy ignores DOM class |
| `vite-plugin-node-polyfills` at scaffold | `@anthropic-ai/sdk` uses `node:crypto`, `node:stream`; must be configured before any SDK code; check `openai` and `@google/generative-ai` for same |
| One API key per provider | Anthropic, OpenAI, Google each get a separate key field; only keys for providers in use are required |

### Critical Pitfalls (from research)

1. `vite-plugin-node-polyfills` must be installed at project init — SDK crashes at first API call without it; verify all three provider packages need it
2. `dangerouslyAllowBrowser: true` must be set on Anthropic SDK client instantiation — hard runtime error otherwise; create client in factory, not at module scope
3. API key must never appear in `.env` / `VITE_` prefix — Vite inlines these into the public bundle; keys must only enter through user-facing input fields into React state
4. `darkMode: 'class'` must be set in `tailwind.config.js` — `'media'` default defeats manual toggle with no error
5. Generic error catch with no type differentiation — each provider SDK exposes typed errors; build the error classifier at Phase 3, not as a retrofit

### Open Questions

1. Tailwind v4 GA status — verify before scaffolding (may supersede PostCSS approach)
2. Canonical model IDs — verify `claude-sonnet-4-5`, `claude-haiku-4-5`, `gpt-4o`, `gpt-4o-mini`, `gemini-1.5-pro`, `gemini-1.5-flash` are current GA identifiers before wiring into model selectors
3. `max_tokens` exposure — decide at Phase 3: configurable field or hardcoded 4096 with `stop_reason` indicator
4. `openai` and `@google/generative-ai` polyfill needs — confirm whether these packages require `vite-plugin-node-polyfills` like the Anthropic SDK does
5. CORS confirmation for all three providers — empirically true but not formally documented for OpenAI and Google; verify before finalizing no-backend architecture

### Todos

(none yet)

### Blockers

(none)

## Session Continuity

Last agent: gsd-roadmapper
Last action: Rebuilt ROADMAP.md, STATE.md, updated REQUIREMENTS.md traceability — multi-provider two-panel scope; 24 requirements mapped
Next action: Run `/gsd:plan-phase 1` to plan Phase 1 — Shell + Infrastructure
