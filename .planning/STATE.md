# State: PromptLab

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-12)

**Core value:** A developer can run the same prompt against any number of LLMs simultaneously, score each response independently, and export the full comparison session as JSON — entirely in the browser.
**Current focus:** Phase 7 — UX Overhaul

## Current Phase

Phase: 7 of 7 (UX Overhaul) — In progress
Plan: 5 of N (complete)
Status: In progress — Plans 07-01, 07-02, 07-03, 07-04, 07-05 complete
Last activity: 2026-05-18 - Completed 07-05 (Diff/Highlight Mode): computeUniqueWords in computeDiff.ts, Panel yellow highlights, PanelGrid GitCompare toggle

Progress: ██████░ 86% (6/7 phases complete; Phase 7 in progress)

## Phase History

| Phase | Name | Status | Plans | Completed |
|-------|------|--------|-------|-----------|
| 1 | Shell + Infrastructure | Complete | 1/1 | 2026-05-13 |
| 2 | Input Surface | Complete | 3/3 | 2026-05-13 |
| 3 | API Integration + Response | Complete | 3/3 | 2026-05-13 |
| 4 | History Panel | Complete | 1/1 | 2026-05-13 |
| 5 | Evaluation + Export | Complete | 2/2 | 2026-05-15 |
| 6 | Polish + Table Stakes | Complete | 1/1 | 2026-05-18 |
| 7 | UX Overhaul | In progress | 1/N | — |

## Performance Metrics

- Phases completed: 6 / 6
- Requirements delivered: 24 / 24 (UI-01, UI-02, CONF-01, CONF-02, CONF-03, CONF-04, CONF-05, CONF-06, EXEC-01, EXEC-02, EXEC-03, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04, HIST-01, HIST-02, HIST-03, HIST-04, EVAL-01, EVAL-02, EXPO-01, EXPO-02)
- Plans executed: 13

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
| HistoryItem reads exclusively from run.panels — never state.panelResults | Enforces HIST-03 immutability: post-run edits to prompts do not alter history entries |
| Each HistoryItem owns its own open/closed useState | Satisfies HIST-02: multiple items can be expanded simultaneously without lifted state |
| HistoryPanel does NOT reverse runs array | Reducer already prepends on RUN_COMPLETE; iteration order is already newest-first |
| Score badge guard (p.score !== null) in HistoryItem | Phase 4 scores are always null; Phase 5 scoring will render automatically without code changes here |
| ApiKeyField is a non-exported subcomponent of ApiKeySection | Prevents misuse; only ApiKeySection is the public API for key input |
| resize-y required on textareas | @tailwindcss/forms sets resize:none by default; resize-y overrides it |
| Input snapshot before RUN_START in handleRun | Locks Run record to values at click-time; post-click edits don't alter history |
| canRun checks requiredProviders (Set from active panels), not all 3 providers | User only needs keys for providers currently in use across active panels |
| No try/catch around Promise.all in handleRun | callProvider never throws; catch would leave isRunning stuck true on unexpected errors |
| OpenAI browser CORS bug: 401 responses arrive as APIConnectionError "Connection error." | OpenAI doesn't include CORS headers on 401; browser fetch rejects before SDK sees status; reclassified as auth type with hint message |
| score typed as 1\|2\|3\|4\|5\|null (not undefined) in SET_SCORE action | JSON.stringify silently drops undefined; null is preserved as explicit "score": null in export (satisfies EXPO-02) |
| SET_SCORE re-syncs panelResults only for most-recent run (isLatestRun guard) | panelResults drives live PanelGrid; scoring older runs via history must not overwrite it — only runs changes |
| exportRuns has no try/catch | Silent failure worse than console error for developer-facing tool; Blob/URL/anchor available in all target browsers |
| Wave isolation: state primitives in Wave 1 (05-01), UI wiring in Wave 2 (05-02) | Keeps reducer logic out of UI plans; Plan 02 is pure wiring exercise |
| HistoryDrawer uses div[role=button] for handle (not button) to allow nested Export button | HTML forbids interactive elements inside button; div[role=button] with onKeyDown is the correct pattern |
| max-h-[50vh] mandatory on HistoryDrawer sliding content div | translate-y-full translates by 100% of element height; auto height resolves to 0px so animation is invisible without explicit max-height |
| Content div before handle div in HistoryDrawer DOM | fixed bottom-0 pins last DOM child to viewport bottom; handle must be last so it stays pinned; content stacks above |
| pb-20 on main clears the 44px drawer handle | 80px bottom padding ensures drawer handle never obscures the last content element |
| sessionStorage for intra-session UI state (not localStorage) | Collapse state lives only in the session; consistent with "no persistence in v1" principle; key 'promptlab.systemPromptOpen' |
| System prompt collapsed by default (null === 'true' is false) | Engineers see the comparison surface immediately on first load; no special init needed — getItem returns null on first visit |
| PROVIDER_BADGE stored in models.ts (not Panel.tsx) | Any future component (diff view, focused view) can import provider colors from one source without touching Panel |
| flex-wrap on Panel header row; min-w-0 on select | Handles narrow panels in 3-column xl grid (~350px); prevents model name overflow in flex item |
| Panel chips + copy button conditional on result?.status === 'success' | No empty placeholder space during loading or error states; header stays compact |
| Native popover API (popover=auto + popovertarget) for API key overlay | Zero JS, browser top-layer rendering avoids z-index wars with HistoryDrawer; light-dismiss built-in |
| vite-env.d.ts requires import 'react' for declare module augmentation | Without the import the file is ambient and declare module creates a new module instead of merging |
| Diff mode uses pure Set word-exclusion (no npm diff package) | \b\w+\b tokens, case-insensitive; punctuation excluded as noise; zero dependencies, pure TS |
| diffMode reset on useEffect([isRunning]) leading edge, not run completion | Correct moment to clear prior diff state is when a new run starts, not when it ends |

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
3. ~~CORS confirmation for all three providers~~ RESOLVED (03-03): All three confirmed via live human checkpoint. Anthropic and Google return full CORS headers. OpenAI DOES support CORS on success, but omits CORS headers on 401 responses (causing auth errors to appear as network errors — handled in classifyOpenAIError).

### Roadmap Evolution

- Phase 7 added 2026-05-14: UX Overhaul — all 12 improvements confirmed by user (collapse system prompt, API keys in header popover, free-height responses, history as bottom drawer, provider color badges, chips in panel header, diff mode, copy button, focused full-width view, inline temp slider, inline Run button)

### Todos

(none)

### Blockers

(none)

## Session Continuity

Last agent: gsd-execute-phase (07-05)
Last action: 2026-05-18 — 07-05 complete; computeDiff.ts created, Panel.tsx highlights added, PanelGrid diff toggle added; 07-05-SUMMARY.md created; STATE.md updated
Next action: Phase 7 remaining plans (06...)
Resume file: None
