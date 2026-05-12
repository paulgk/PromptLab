# Roadmap: PromptLab

**Created:** 2026-05-12
**Depth:** Standard
**Coverage:** 23/23 v1 requirements mapped

## Overview

PromptLab is a single-screen React SPA for iterating on Anthropic prompts, scoring results, and exporting sessions as JSON — entirely in the browser. The six phases follow strict dependency order: each phase produces a runnable application state that unblocks the next. Phases 1–2 build the shell and wired inputs, Phase 3 connects the live API, Phases 4–5 layer history and evaluation on top of real run data, and Phase 6 closes the table-stakes gaps that make the tool production-quality.

---

## Phases

### Phase 1 — Shell + Infrastructure

**Goal:** A developer can open the app in a browser, see the two-column layout in dark mode, and confirm the project scaffolding is correct before any feature logic is written.

**Dependencies:** None

**Requirements:** UI-01, UI-02

**Success Criteria:**
1. The app opens in a browser and renders a two-column dark layout with no console errors.
2. Toggling dark mode (via class on `<html>`) visibly switches the theme — it is not driven by OS preference.
3. The app builds to a static Vite bundle (`vite build` passes) and is deployable to Vercel without server-side config.
4. No runtime crashes occur from missing Node built-in polyfills (`node:crypto`, `node:stream`) when the dev server starts.

---

### Phase 2 — Input Surface

**Goal:** A developer can fill in every input field — API key, system prompt, user message, model — and see the values reflected in state, with the Run button visible but not yet functional.

**Dependencies:** Phase 1

**Requirements:** CONF-01, CONF-02, CONF-03, CONF-05

**Success Criteria:**
1. User can type a system prompt in a resizable textarea and see it update as they type.
2. User can type a user message in a separate resizable textarea and see it update as they type.
3. User can select a model from a dropdown showing Claude Sonnet 4.5 and Claude Haiku 4.5.
4. User can enter an API key into a field that displays "Your key lives only in this browser session" and the value is held in React state only — no localStorage, no network call triggered.

---

### Phase 3 — API Integration + Response

**Goal:** A developer can run a prompt against the Anthropic API and immediately see the response text, latency, token counts, and a meaningful error message if anything goes wrong.

**Dependencies:** Phase 2

**Requirements:** EXEC-01, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04

**Success Criteria:**
1. Clicking Run triggers an Anthropic API call with the current system prompt, user message, and selected model; the response text appears on screen after the call completes.
2. While the API call is in flight, a loading indicator is visible and the Run button is disabled; both clear when the response arrives.
3. Latency in milliseconds and input/output token counts are displayed alongside the response text.
4. API errors surface with distinct, actionable messages: authentication failure, rate limit exceeded, network error, and generic API error are each distinguishable — not a single generic catch message.

---

### Phase 4 — History Panel

**Goal:** A developer can review every run from the current session in a history panel, expanding any item to inspect the full inputs and response.

**Dependencies:** Phase 3

**Requirements:** HIST-01, HIST-02, HIST-03, HIST-04

**Success Criteria:**
1. After completing one or more runs, the history panel lists them in reverse-chronological order with model, timestamp, score (if set), and a truncated user message preview.
2. Clicking a history item expands it to show the full system prompt, user message, and response text that were captured at run time — not the current editor state.
3. Refreshing the page clears the history panel entirely, confirming session-only behavior.

---

### Phase 5 — Evaluation + Export

**Goal:** A developer can score any run on a 1–5 scale, attach notes, copy a response to clipboard, and export the full session as a JSON file.

**Dependencies:** Phase 4

**Requirements:** EVAL-01, EVAL-02, EXPO-01, EXPO-02

**Success Criteria:**
1. User can assign a numeric score (1–5) to any completed run; the score appears on the history card for that run.
2. User can add optional freeform notes to any run; notes persist in session state and appear in the expanded history view.
3. User can click a copy button on any run to copy its response text to the clipboard with a single click.
4. User can click Export to download a JSON file containing all runs in the session — each with inputs, response, latency, token counts, score, and notes; null scores are serialized cleanly (not omitted silently).

---

### Phase 6 — Polish + Table Stakes

**Goal:** A developer using PromptLab finds it as capable and frictionless as any first-class prompt playground — keyboard shortcut, clear button, temperature control, and empty states all present.

**Dependencies:** Phase 5

**Requirements:** CONF-04, EXEC-02, EXEC-03

**Success Criteria:**
1. Pressing Cmd+Enter (Mac) or Ctrl+Enter (Windows) triggers Run from anywhere in the input surface — identical behavior to clicking the Run button.
2. Clicking the Clear button resets all input fields (system prompt, user message) and returns the UI to its initial empty state without a page reload.
3. A temperature slider (0.0–1.0) is visible and its value is passed to the Anthropic API call on each run.

---

## Progress

| Phase | Name | Requirements | Status |
|-------|------|--------------|--------|
| 1 | Shell + Infrastructure | UI-01, UI-02 | Not started |
| 2 | Input Surface | CONF-01, CONF-02, CONF-03, CONF-05 | Not started |
| 3 | API Integration + Response | EXEC-01, EXEC-04, RESP-01, RESP-02, RESP-03, RESP-04 | Not started |
| 4 | History Panel | HIST-01, HIST-02, HIST-03, HIST-04 | Not started |
| 5 | Evaluation + Export | EVAL-01, EVAL-02, EXPO-01, EXPO-02 | Not started |
| 6 | Polish + Table Stakes | CONF-04, EXEC-02, EXEC-03 | Not started |

**Coverage:** 23/23 v1 requirements mapped. No orphans.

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
*Last updated: 2026-05-12 after initial creation*
