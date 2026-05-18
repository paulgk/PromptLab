# Roadmap: PromptLab

**Created:** 2026-05-12
**Depth:** Standard
**Coverage:** 24/24 v1 requirements mapped

## Overview

PromptLab is a single-screen React SPA for running the same prompt against N LLMs simultaneously, scoring each response independently, and exporting the full comparison session as JSON — entirely in the browser. Phases follow strict dependency order: each phase produces a runnable application state that unblocks the next. Phases 1–2 build the scaffold and the dynamic N-panel input surface, Phase 3 wires all three provider SDKs and fires all panels simultaneously via `Promise.all`, Phases 4–5 layer session history and evaluation on real run data, and Phase 6 closes the table-stakes gaps (keyboard shortcut, clear button, temperature slider) that make the tool first-class.

---

## Phases

### Phase 1 — Shell + Infrastructure

**Goal:** A developer can open the app in a browser, see the dark-themed skeleton layout with a responsive panel grid, and confirm the project scaffolding — including polyfills for all three provider SDKs — is correct before any feature logic is written.

**Dependencies:** None

**Requirements:** UI-01, UI-02

**Success Criteria:**
1. The app opens in a browser and renders a dark-themed layout skeleton with a CSS grid area where response panels will live; there are no console errors and no missing-module warnings.
2. The dark theme is driven by a class on `<html>` (not OS preference alone) — changing `darkMode` from `'class'` to `'media'` in `tailwind.config.js` visibly breaks the theme, confirming the correct strategy is wired.
3. `vite build` completes without errors and the output is a static bundle with no server-side entry points; the built files deploy to Vercel and the app loads from the CDN URL.
4. Importing all three provider SDK packages (`@anthropic-ai/sdk`, `openai`, `@google/generative-ai`) into the app does not produce Node built-in errors at startup — `vite-plugin-node-polyfills` is configured and covering `node:crypto`, `node:stream`, and related builtins for all three packages.

---

### Phase 2 — Input Surface

**Goal:** A developer can configure the full input surface — system prompt, user message, any number of panels each with its own model selector, and API keys per provider — and see all values reflected in state, with a visible but non-functional Run button.

**Dependencies:** Phase 1

**Requirements:** CONF-01, CONF-02, CONF-03, CONF-05, CONF-06

**Success Criteria:**
1. User can type a system prompt in a resizable textarea and a user message in a separate resizable textarea; both are shared inputs that sit above the panel grid and update in state as the user types.
2. The app starts with 2 panels. User can click "Add Panel" to insert additional panels one at a time; user can click a remove control on any panel to delete it; at least 1 panel always remains (the remove control is hidden or disabled on the last panel). The panel grid auto-wraps in a responsive CSS grid as panels are added.
3. Each panel has an independent model selector listing all 6 models across 3 providers (Claude Sonnet 4.5, Claude Haiku 4.5, GPT-4o, GPT-4o mini, Gemini 2.5 Pro, Gemini 2.5 Flash); changing the selector on one panel has no effect on any other panel.
4. User can enter API keys for Anthropic, OpenAI, and Google in separate labeled fields; each field displays a "Your key lives only in this browser session" notice; no key value is written to localStorage, sessionStorage, or sent over the network.

---

### Phase 3 — API Integration + Response

**Goal:** A developer can click Run and see every active panel fire its own API call simultaneously, each independently displaying response text, latency, token counts, and a typed error message if anything goes wrong — with Run disabled until all panels settle.

**Dependencies:** Phase 2

**Requirements:** EXEC-01, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04

**Success Criteria:**
1. Clicking Run dispatches API calls for all active panels simultaneously via `Promise.all`; all panels begin showing loading indicators at the same instant, and each panel's response renders independently as its own call completes — a fast panel does not wait for a slow one.
2. Each panel displays its own response text, latency in milliseconds, and input/output token counts after its API call settles; the values are specific to that panel's provider and model.
3. Run is disabled for the entire duration that any panel's API call is in flight; it re-enables only when every active panel has settled (success or error).
4. If a panel's API call fails, that panel displays a typed error message distinguishing authentication failure, rate limit exceeded, network error, and generic API error; other panels are unaffected and display their results normally.
5. Each completed run is stored as a `Run` record with a `panels: PanelResult[]` array — one entry per active panel — capturing model, provider, response text, latency, input tokens, output tokens, and error state; the shape is not fixed to two panels.

**Plans:** 3 plans

Plans:
- [x] 03-01-PLAN.md — Provider API layer (src/lib/api.ts): callProvider dispatcher + typed error classifier across Anthropic, OpenAI, Google
- [x] 03-02-PLAN.md — State extension (useLabState: isRunning, panelResults, runs, RUN_START/RUN_COMPLETE) + UI update (Panel idle/loading/success/error states, RunButton onClick, PanelGrid threading)
- [x] 03-03-PLAN.md — App.tsx orchestration (handleRun, Promise.all, canRun derivation) + human-verify end-to-end checkpoint with real API calls

---

### Phase 4 — History Panel

**Goal:** A developer can review every run from the current session in a history panel, seeing which models were used and expanding any item to inspect the full inputs and all panel responses captured at the moment the run completed.

**Dependencies:** Phase 3

**Requirements:** HIST-01, HIST-02, HIST-03, HIST-04

**Success Criteria:**
1. After completing one or more runs, the history panel lists them in reverse-chronological order; the list updates immediately after each run without a page action.
2. Each history item shows all model names used in that run (across all N panels), the run timestamp, per-panel scores (if already set), and a truncated preview of the user message.
3. Expanding a history item reveals the full system prompt, full user message, temperature, and the complete response text for every panel — all captured at the moment Run fired, not the current editor state; editing the prompt after a run does not alter history.
4. Refreshing the browser tab clears the history panel entirely, confirming no data was written to localStorage, sessionStorage, or any external store.

**Plans:** 1 plan

Plans:
- [x] 04-01-PLAN.md — HistoryPanel + HistoryItem components, aside wiring in App.tsx, end-to-end human verify

---

### Phase 5 — Evaluation + Export

**Goal:** A developer can score each panel's response independently, add shared run notes, copy any response to clipboard, and export the entire session as a JSON file that faithfully captures all run data including null scores.

**Dependencies:** Phase 4

**Requirements:** EVAL-01, EVAL-02, EXPO-01, EXPO-02

**Success Criteria:**
1. After a run completes, user can assign an independent numeric score (1–5) to each panel's response; each panel's score control is independent; the assigned score appears on the corresponding history card for that run.
2. User can add optional freeform notes to a run; the notes are shared across all panels for that run, persist in session state, and appear in the expanded history view for that run.
3. User can click a copy button on any panel to copy its response text to the clipboard in a single click; the button is present on every panel regardless of how many panels exist.
4. User can click Export to download a JSON file; the file contains an array of all session runs, each with shared inputs (system prompt, user message, temperature, notes, timestamp) and a `panels` array (one object per panel with model, provider, response text, latency ms, input tokens, output tokens, score); scores that have not been set are serialized as `null`, not omitted.

**Plans:** 2 plans

Plans:
- [x] 05-01-PLAN.md — State layer: SET_SCORE + SET_NOTES reducer actions and src/lib/exportRuns.ts utility
- [x] 05-02-PLAN.md — UI layer: score buttons + copy button in Panel.tsx, notes textarea in HistoryItem.tsx, Export button + dispatch wiring in App.tsx (with human verification)

---

### Phase 6 — Polish + Table Stakes

**Goal:** A developer using PromptLab finds it as capable and frictionless as any first-class prompt playground — keyboard shortcut, clear button, and temperature control are all present and wired to real API behavior.

**Dependencies:** Phase 5

**Requirements:** CONF-04, EXEC-02, EXEC-03

**Success Criteria:**
1. Pressing Cmd+Enter (Mac) or Ctrl+Enter (Windows) while focus is anywhere in the input surface triggers Run — identical behavior to clicking the Run button, including the disabled-while-in-flight guard.
2. Clicking the Clear button resets the system prompt, user message, and temperature fields to their initial empty/default state without a page reload; panel configuration (model selections, panel count) is preserved.
3. A temperature slider (0.0–1.0, step 0.1) is visible in the input surface; its current value is displayed alongside the slider; the value is included in every API call on the next Run — changing temperature between runs produces observably different responses.

**Plans:** 1 plan

Plans:
- [x] 06-01-PLAN.md — Temperature slider, Cmd/Ctrl+Enter shortcut, and Clear button

---

### Phase 7 — UX Overhaul

**Goal:** An engineer opening PromptLab for the first time sees the comparison surface immediately — not a wall of textareas and API key fields — and can focus, configure, and compare results without the UI getting in the way.

**Dependencies:** Phase 6

**Requirements:** (UX — no new requirement IDs; improvements to existing delivered requirements)

**Success Criteria:**
1. System prompt is collapsed by default; user can expand it with one click; collapse state persists across runs in the session.
2. API keys are accessible via a header popover (🔑 icon) and are not visible in the main layout unless the popover is open; key entry and saving behavior is unchanged.
3. Response panels use free-height layout (no `max-h-64` cap); the page scrolls naturally; all response text is visible without a secondary scroll area inside each panel.
4. History is rendered as a collapsible bottom drawer (not a fixed aside); the main content area is full-width when the drawer is closed.
5. Each model selector shows a provider color badge (purple = Anthropic, green = OpenAI, blue = Google) so users can distinguish panels at a glance.
6. Token count and latency chips appear in the panel header (alongside the model selector), not below the response body.
7. A diff/highlight toggle is available when 2+ panels have responses; toggling it visually marks text present in one panel but not others.
8. Each panel has a prominent copy-to-clipboard button visible after a response is received.
9. A focused full-width view is available (click to expand a single panel); pressing Escape or clicking outside returns to grid view.
10. The temperature slider is compact and inline with the user message row (not a separate section).
11. The Run button is visually inline with the user message input row.

**Plans:** 6 plans

Plans:
- [x] 07-01-PLAN.md — App layout restructure: free-height panels + collapsible history bottom drawer + inline Run row
- [x] 07-02-PLAN.md — Panel header overhaul: provider color badge + token/latency chips + copy button; remove max-h-64 cap
- [x] 07-03-PLAN.md — SharedInputs: collapsible session-persistent system prompt + compact inline temperature slider
- [x] 07-04-PLAN.md — API keys header popover (native popover) replacing the main-layout key fields
- [x] 07-05-PLAN.md — Diff/highlight mode: word-set exclusion + PanelGrid toggle + Panel highlighting
- [x] 07-06-PLAN.md — Focused full-width panel overlay with Escape / outside-click dismissal

*Last updated: 2026-05-18 — Phase 7 complete; all 11 SC verified*

---

## Progress

| Phase | Name | Requirements | Status |
|-------|------|--------------|--------|
| 1 | Shell + Infrastructure | UI-01, UI-02 | Complete |
| 2 | Input Surface | CONF-01, CONF-02, CONF-03, CONF-05, CONF-06 | Complete |
| 3 | API Integration + Response | EXEC-01, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04 | Complete |
| 4 | History Panel | HIST-01, HIST-02, HIST-03, HIST-04 | Complete |
| 5 | Evaluation + Export | EVAL-01, EVAL-02, EXPO-01, EXPO-02 | Complete |
| 6 | Polish + Table Stakes | CONF-04, EXEC-02, EXEC-03 | Complete |
| 7 | UX Overhaul | (UX improvements) | Not started |

**Coverage:** 24/24 v1 requirements mapped. No orphans.

---

## Requirement Coverage Map

| Requirement | Phase |
|-------------|-------|
| UI-01 | 1 |
| UI-02 | 1 |
| CONF-01 | 2 |
| CONF-02 | 2 |
| CONF-03 | 2 |
| CONF-05 | 2 |
| CONF-06 | 2 |
| EXEC-01 | 3 |
| EXEC-04 | 3 |
| RESP-01 | 3 |
| RESP-02 | 3 |
| RESP-03 | 3 |
| RESP-04 | 3 |
| HIST-01 | 4 |
| HIST-02 | 4 |
| HIST-03 | 4 |
| HIST-04 | 4 |
| EVAL-01 | 5 |
| EVAL-02 | 5 |
| EXPO-01 | 5 |
| EXPO-02 | 5 |
| CONF-04 | 6 |
| EXEC-02 | 6 |
| EXEC-03 | 6 |

---

*Roadmap created: 2026-05-12*
*Last updated: 2026-05-18 — Phase 7 planned (UX Overhaul: 6 plans across 4 waves)*
