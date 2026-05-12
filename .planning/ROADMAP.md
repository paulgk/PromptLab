# Roadmap: PromptLab

**Created:** 2026-05-12
**Depth:** Standard
**Coverage:** 24/24 v1 requirements mapped

## Overview

PromptLab is a single-screen React SPA for running the same prompt against two different LLMs side by side, scoring each response, and exporting the comparison session as JSON — entirely in the browser. The six phases follow strict dependency order: each phase produces a runnable application state that unblocks the next. Phases 1–2 build the shell and wired inputs for a two-panel, multi-provider layout, Phase 3 connects all three provider SDKs and fires both panels simultaneously, Phases 4–5 layer history and evaluation on top of real paired run data, and Phase 6 closes the table-stakes gaps that make the tool production-quality.

---

## Phases

### Phase 1 — Shell + Infrastructure

**Goal:** A developer can open the app in a browser, see the two-panel dark layout, and confirm the project scaffolding — including polyfills for all three provider SDKs — is correct before any feature logic is written.

**Dependencies:** None

**Requirements:** UI-01, UI-02

**Success Criteria:**
1. The app opens in a browser and renders a dark-themed two-panel skeleton layout with no console errors.
2. Toggling dark mode (via class on `<html>`) visibly switches the theme — it is not driven by OS preference alone.
3. The app builds to a static Vite bundle (`vite build` passes) and is deployable to Vercel without server-side configuration.
4. No runtime crashes occur from missing Node built-in polyfills (`node:crypto`, `node:stream`) when the dev server starts — polyfills are confirmed working for all three provider SDK packages.

---

### Phase 2 — Input Surface

**Goal:** A developer can fill in every input field — system prompt, user message, a model for each panel, and API keys for each provider in use — and see all values reflected in state, with the Run button visible but not yet functional.

**Dependencies:** Phase 1

**Requirements:** CONF-01, CONF-02, CONF-03, CONF-05, CONF-06

**Success Criteria:**
1. User can type a system prompt in a resizable textarea and a user message in a separate resizable textarea; both update as they type and are visually shared across both panels.
2. User can select a model independently for Panel A and Panel B from a dropdown listing all six models (Claude Sonnet 4.5, Claude Haiku 4.5, GPT-4o, GPT-4o mini, Gemini 1.5 Pro, Gemini 1.5 Flash); both selectors are independent.
3. User can enter API keys for each provider (Anthropic, OpenAI, Google) in separate labeled fields, each displaying a "Your key lives only in this browser session" notice; values are held in React state only — no localStorage, no network call triggered.

---

### Phase 3 — API Integration + Response

**Goal:** A developer can click Run and immediately see both panels respond — each calling its own provider simultaneously — with response text, latency, token counts, and a meaningful per-panel error message if anything goes wrong.

**Dependencies:** Phase 2

**Requirements:** EXEC-01, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04

**Success Criteria:**
1. Clicking Run fires API calls to both selected models simultaneously (not sequentially); both panels begin showing loading indicators at the same time, and each panel's response appears independently as its own call completes.
2. Each panel displays its response text, latency in milliseconds, and input/output token counts after its API call completes; the values are specific to that panel's model and provider.
3. While either API call is in flight, the Run button is disabled; it re-enables only when both calls have settled (success or error).
4. If an API call fails, the affected panel displays a typed error message distinguishing authentication failure, rate limit exceeded, network error, and generic API error — not a single catch-all message — leaving the other panel unaffected.

---

### Phase 4 — History Panel

**Goal:** A developer can review every comparison run from the current session in a history panel, expanding any item to inspect the full paired inputs and both responses.

**Dependencies:** Phase 3

**Requirements:** HIST-01, HIST-02, HIST-03, HIST-04

**Success Criteria:**
1. After completing one or more runs, the history panel lists them in reverse-chronological order; each item shows both model names used, the timestamp, per-panel scores (if set), and a truncated user message preview.
2. Clicking a history item expands it to show the full system prompt, user message, and both response texts captured at run time — not the current editor state.
3. Refreshing the page clears the history panel entirely, confirming session-only behavior with no persistence to localStorage or any external store.

---

### Phase 5 — Evaluation + Export

**Goal:** A developer can score each panel's response independently on a 1–5 scale, attach shared notes to the run pair, copy either response to clipboard, and export the full comparison session as a JSON file.

**Dependencies:** Phase 4

**Requirements:** EVAL-01, EVAL-02, EXPO-01, EXPO-02

**Success Criteria:**
1. User can assign an independent numeric score (1–5) to each panel's response after a run completes; the score for each panel appears on the corresponding history card.
2. User can add optional freeform notes to a run pair; notes persist in session state and appear in the expanded history view for that run.
3. User can click a copy button on either panel to copy its response text to the clipboard with a single click.
4. User can click Export to download a JSON file containing all runs in the session — each with shared inputs, both responses, latency, token counts, per-panel scores, and notes; null scores are serialized cleanly (not silently omitted).

---

### Phase 6 — Polish + Table Stakes

**Goal:** A developer using PromptLab finds it as capable and frictionless as any first-class prompt playground — keyboard shortcut, clear button, and temperature control all present and working.

**Dependencies:** Phase 5

**Requirements:** CONF-04, EXEC-02, EXEC-03

**Success Criteria:**
1. Pressing Cmd+Enter (Mac) or Ctrl+Enter (Windows) triggers Run from anywhere in the input surface — identical behavior to clicking the Run button.
2. Clicking the Clear button resets all input fields (system prompt, user message) and returns the UI to its initial empty state without a page reload.
3. A temperature slider (0.0–1.0) is visible and its value is passed to both API calls on each run.

---

## Progress

| Phase | Name | Requirements | Status |
|-------|------|--------------|--------|
| 1 | Shell + Infrastructure | UI-01, UI-02 | Not started |
| 2 | Input Surface | CONF-01, CONF-02, CONF-03, CONF-05, CONF-06 | Not started |
| 3 | API Integration + Response | EXEC-01, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04 | Not started |
| 4 | History Panel | HIST-01, HIST-02, HIST-03, HIST-04 | Not started |
| 5 | Evaluation + Export | EVAL-01, EVAL-02, EXPO-01, EXPO-02 | Not started |
| 6 | Polish + Table Stakes | CONF-04, EXEC-02, EXEC-03 | Not started |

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
*Last updated: 2026-05-12 — rebuilt for multi-provider two-panel scope; CONF-06 added to Phase 2; all Phase 3 criteria updated for simultaneous dual-provider execution*
