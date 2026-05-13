# State: PromptLab

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-12)

**Core value:** A developer can run the same prompt against any number of LLMs simultaneously, score each response independently, and export the full comparison session as JSON — entirely in the browser.
**Current focus:** Phase 3 — API Integration

## Current Phase

Phase: 3 of 6 (API Integration)
Plan: 2 of 3
Status: In progress
Last activity: 2026-05-13 - Completed 03-02-PLAN.md (run state + panel UI)

Progress: ██░░░░ 42% (2/6 phases complete, Phase 3: 2/3 plans done)

## Phase History

| Phase | Name | Status | Plans | Completed |
|-------|------|--------|-------|-----------|
| 1 | Shell + Infrastructure | Complete | 1/1 | 2026-05-13 |
| 2 | Input Surface | Complete | 3/3 | 2026-05-13 |

## Performance Metrics

- Phases completed: 2 / 6
- Requirements delivered: 7 / 24 (UI-01, UI-02, CONF-01, CONF-02, CONF-03, CONF-05, CONF-06)
- Plans executed: 6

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
| Tailwind CSS v4 with @tailwindcss/vite plugin | v4 reached GA and works with Vite 6; use @plugin directive for forms, not @import |
| class="dark" on html + @custom-variant dark | Tailwind v4 dark mode via DOM class; @custom-variant generates :where(.dark, .dark *) selectors |
| `vite-plugin-node-polyfills@0.26.0` | 0.22.0 incompatible with Vite 6; 0.26.0 adds Vite 6/7/8 peer support; all 3 SDKs load cleanly |
| `dangerouslyAllowBrowser: true` on Anthropic SDK client | Hard runtime error without this flag; instantiate client in a factory function, never at module scope |
| `dangerouslyAllowBrowser: true` on OpenAI SDK client also (not just Anthropic) | Same hard requirement as Anthropic; confirmed during 03-01 implementation |
| Client instantiation inside each call function, never at module scope | Prevents API key lock-in at import time and avoids dangerouslyAllowBrowser triggering before user enters key |
| `callProvider` never throws — always resolves with PanelResult | Contract that Promise.all over N panels relies on; one failing panel cannot reject entire run |
| MAX_TOKENS hardcoded at 4096 (not configurable in v1) | Generous default; configurable field deferred; aligns with open question resolution from Phase 3 |
| Google SDK method is `ai.models.generateContent` (not `model.generateContent`) | `@google/genai` v2 unified SDK has different API shape than legacy `@google/generative-ai` |
| One API key per provider in separate labeled fields | Anthropic, OpenAI, and Google each get their own field; only keys for providers currently in use are required |
| Temperature slider deferred to Phase 6 | Table-stakes polish; does not block core API integration in Phase 3 |
| gemini-2.5-pro and gemini-2.5-flash replace gemini-1.5 variants | 2.5 are current GA models; 1.5 IDs removed from codebase entirely |
| MODEL_CONFIGS is single source of truth for model→provider→label mapping | No inline provider maps elsewhere; all lookups via src/constants/models.ts |
| Minimum 1 panel enforced in reducer (not in UI) | REMOVE_PANEL returns unchanged state when panels.length <= 1; UI never validates this |
| Panel IDs generated via crypto.randomUUID() in makePanel() only | Never generated in JSX render path; reducer is the sole source of panel IDs |
| RunButton onClick added in 03-02; wired to run handler in 03-03 | Placeholder pattern: add prop in same plan as UI work, wire in orchestration plan |
| isLoading derived in PanelGrid (isRunning && !result), not stored in state | Avoids intermediate state window; RUN_START clears panelResults so derivation is always accurate |
| RUN_COMPLETE sets isRunning=false in same return as populating panelResults | No render cycle where results appear but spinner still shows |
| runs array prepends newest first | History panel in Phase 4 expects reverse-chronological order |
| ApiKeyField is a non-exported subcomponent of ApiKeySection | Prevents misuse; only ApiKeySection is the public API for key input |
| resize-y required on textareas | @tailwindcss/forms sets resize:none by default; resize-y overrides it |

### Critical Pitfalls (from research + Phase 1 execution)

1. `vite-plugin-node-polyfills` must be installed at project init — SDK crashes at first API call without it; use 0.26.0+ for Vite 6 compatibility
2. `dangerouslyAllowBrowser: true` must be set on Anthropic SDK client instantiation — hard runtime error otherwise; create client in a factory function, not at module scope
3. API key must never appear in `.env` / `VITE_` prefix — Vite inlines these into the public bundle; keys must only enter the app through user-facing input fields into React state
4. Tailwind v4 @plugin syntax — use `@plugin "@tailwindcss/forms"` NOT `@import "@tailwindcss/forms"` (the @import form causes a build error)
5. nodePolyfills must be FIRST in vite.config.ts plugins array before react() and tailwindcss()
6. Generic error catch with no type differentiation — each provider SDK exposes typed errors (auth, rate limit, network, generic); build the error classifier at Phase 3 integration time, not as a retrofit
7. `JSON.stringify` silently drops `undefined` values — scores not yet set must be stored as `null`, not `undefined`, or they vanish from the export

### Open Questions

1. ~~Canonical model IDs~~ RESOLVED (02-01): gemini-2.5-pro and gemini-2.5-flash confirmed; full MODEL_CONFIGS in src/constants/models.ts
2. ~~`max_tokens` exposure~~ RESOLVED (03-01): hardcoded at 4096; configurable field deferred to Phase 6 polish
3. CORS confirmation for all three providers — empirically true that all three allow browser-direct calls, but not formally documented for all; verify with a test call before finalizing no-backend architecture

### Todos

(none)

### Blockers

(none)

## Session Continuity

Last agent: gsd-execute-plan
Last action: Completed 03-02-PLAN.md — run state + panel UI; 3 tasks, 4 files modified, tsc + eslint clean
Next action: Execute 03-03-PLAN.md (App.tsx orchestration — wire RUN_START/RUN_COMPLETE + callProvider)
Resume file: None
