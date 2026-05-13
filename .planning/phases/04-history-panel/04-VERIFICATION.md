---
phase: 04-history-panel
verified: 2026-05-13T00:00:00Z
status: human_needed
score: 9/9 automated must-haves verified
human_verification:
  - test: "Empty-state hint visible before any run"
    expected: "'No runs yet. Hit Run to start comparing.' appears in the History section"
    why_human: "Requires browser render to confirm DOM output"
  - test: "New history entry appears after run completes without any extra user action"
    expected: "Entry is visible immediately after Run finishes"
    why_human: "Requires live async behavior — React re-render after dispatch can't be verified statically"
  - test: "Reverse-chronological order with multiple runs"
    expected: "Second run's entry appears above first run's entry"
    why_human: "Requires multiple live runs to confirm ordering visually"
  - test: "Expand/collapse toggle — chevron animates, expanded section appears/disappears"
    expected: "Clicking row toggles open state; two different rows can be open simultaneously"
    why_human: "Requires runtime interaction"
  - test: "Snapshot immutability — editing live prompts does not change expanded history entry"
    expected: "Expanded entry retains original system prompt and user message after textarea edits"
    why_human: "Critical correctness property; requires runtime manipulation of both live state and history UI"
  - test: "Refresh clears history — no run data in LocalStorage or SessionStorage"
    expected: "After Cmd+R, History shows empty-state hint; DevTools Storage shows no run data"
    why_human: "Requires browser DevTools inspection"
  - test: "Long response scrolls inside max-h-32 box without breaking aside width"
    expected: "Response text scrolls vertically; aside stays at w-80"
    why_human: "Visual layout check requiring actual content rendering"
  - test: "Error panel renders in red inside expanded view"
    expected: "Failed run shows red errorMessage text, not a response box"
    why_human: "Requires triggering an API error at runtime"
---

# Phase 4: History Panel Verification Report

**Phase Goal:** A developer can review every run from the current session in a history panel, seeing which models were used and expanding any item to inspect the full inputs and all panel responses captured at the moment the run completed.
**Verified:** 2026-05-13
**Status:** human_needed (all 9 automated must-haves pass; 8 items require human runtime testing)
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | After run completes, history entry appears without extra user action | ? HUMAN | Data flow verified: RUN_COMPLETE prepends to `state.runs` (useLabState.ts:76), App.tsx passes `state.runs` to HistoryPanel (App.tsx:83). Runtime render requires human. |
| 2 | Entries listed newest first | ✓ VERIFIED | `runs: [action.run, ...state.runs]` in RUN_COMPLETE (useLabState.ts:76). HistoryPanel maps runs in order with no sort/reverse (HistoryPanel.tsx:19-21). |
| 3 | Collapsed row shows readable timestamp, 80-char preview, model badges | ✓ VERIFIED | `toLocaleTimeString` (HistoryItem.tsx:17-20), `truncate(run.userMessage, 80)` (HistoryItem.tsx:36), `run.panels.map` with `MODEL_CONFIGS[p.modelId].label` (HistoryItem.tsx:38-47). |
| 4 | Score badges appear only when score is not null | ✓ VERIFIED | Guard `{p.score !== null && ...}` at HistoryItem.tsx:44 (collapsed row) and HistoryItem.tsx:81-83 (expanded detail). |
| 5 | Clicking row toggles expanded detail with full inputs and per-panel responses | ? HUMAN | Toggle wiring verified: `useState(false)` at HistoryItem.tsx:15, `onClick={() => setOpen(o => !o)}` at HistoryItem.tsx:26, expanded block at HistoryItem.tsx:51-97 including systemPrompt/userMessage/temperature/per-panel map. Runtime interaction requires human. |
| 6 | Expanded detail reflects immutable run-time snapshot | ✓ VERIFIED | HistoryItem imports only `run: Run` prop. No import of `useLabState`, `state`, or `panelResults` anywhere in HistoryItem.tsx or HistoryPanel.tsx. Expanded detail reads `run.systemPrompt`, `run.userMessage`, `run.temperature`, `run.panels` exclusively. |
| 7 | Multiple items can be expanded simultaneously | ✓ VERIFIED | Each HistoryItem owns `const [open, setOpen] = useState(false)` (HistoryItem.tsx:15). Open state is not lifted to HistoryPanel or App.tsx. |
| 8 | Zero runs shows empty-state hint | ✓ VERIFIED | `if (runs.length === 0) return <p>No runs yet. Hit Run to start comparing.</p>` (HistoryPanel.tsx:9-14). |
| 9 | Refreshing browser clears history (no storage writes) | ✓ VERIFIED | No `localStorage`, `sessionStorage`, or `IndexedDB` references in HistoryItem.tsx, HistoryPanel.tsx, or useLabState.ts. `runs` initialises to `[]` with no persistence (useLabState.ts:40). Visual confirm after refresh requires human. |

**Automated score:** 9/9 truths pass static verification. 8 truths additionally require human runtime confirmation.

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/HistoryPanel.tsx` | Default-exported component, `runs: Run[]` prop, min 15 lines | ✓ VERIFIED | 24 lines; default exports `HistoryPanel`; typed `{ runs: Run[] }`; empty-state + map branch present. |
| `src/components/HistoryItem.tsx` | Default-exported component, `run: Run` prop, local useState, min 60 lines | ✓ VERIFIED | 100 lines; default exports `HistoryItem`; `useState(false)` for toggle; reads only from `run` prop. |
| `src/App.tsx` | Imports HistoryPanel, renders `<HistoryPanel runs={state.runs} />` in aside | ✓ VERIFIED | Line 6: `import HistoryPanel from './components/HistoryPanel'`. Line 83: `<HistoryPanel runs={state.runs} />` inside aside History block. |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/App.tsx` | `src/components/HistoryPanel.tsx` | default import + JSX passing `state.runs` | ✓ WIRED | App.tsx:6 import; App.tsx:83 render with `runs={state.runs}` |
| `src/components/HistoryPanel.tsx` | `src/components/HistoryItem.tsx` | default import + `.map` with `key={run.id}` | ✓ WIRED | HistoryPanel.tsx:1 import; HistoryPanel.tsx:19-21 map with `key={run.id}` |
| `src/components/HistoryItem.tsx` | `run.panels` (PanelResult snapshot) | direct prop read — NOT `state.panelResults` | ✓ WIRED | `run.panels.map(...)` at HistoryItem.tsx:38 and 77. Zero references to `state` or `panelResults`. |
| `src/components/HistoryItem.tsx` | `src/constants/models.ts` (MODEL_CONFIGS) | import + `MODEL_CONFIGS[p.modelId].label` | ✓ WIRED | HistoryItem.tsx:3 import; HistoryItem.tsx:43 and 80 usage. |
| `useLabState` RUN_COMPLETE | `state.runs` | prepend `[action.run, ...state.runs]` | ✓ WIRED | useLabState.ts:76. |

---

## Anti-Patterns Found

No stub patterns, TODO/FIXME markers, placeholder text, empty return values, or console-only handlers found in HistoryItem.tsx or HistoryPanel.tsx.

---

## Human Verification Required

### 1. Empty-state hint is visible before any run

**Test:** Load the app fresh. Scroll the right aside to the History section before clicking Run.
**Expected:** "No runs yet. Hit Run to start comparing." appears in muted gray.
**Why human:** Requires browser DOM render.

### 2. History entry appears immediately after run completes

**Test:** Enter a user message and click Run. Observe the History section as the run completes.
**Expected:** A new entry appears at the top of the History section automatically — no additional click needed.
**Why human:** Depends on async dispatch and React re-render timing.

### 3. Reverse-chronological ordering with multiple runs

**Test:** Complete two runs with different user messages.
**Expected:** The second run's entry appears above the first.
**Why human:** Requires multiple live runs.

### 4. Expand/collapse toggle and simultaneous open items

**Test:** Click a history row. Then click a second history row without closing the first.
**Expected:** Chevron points down when open. Both rows stay expanded. Clicking an open row closes it.
**Why human:** Requires runtime interaction.

### 5. Snapshot immutability (critical correctness check)

**Test:** Complete a run. Expand the history entry. Then edit the User Message textarea to something completely different.
**Expected:** The expanded history entry continues to show the ORIGINAL user message, not the newly typed text. Same for System Prompt.
**Why human:** The static code path is correct (HistoryItem reads only `run` prop), but this must be confirmed at runtime to rule out any indirect re-render or state leak.

### 6. Refresh clears history and no storage writes

**Test:** Complete 2+ runs. Press Cmd+R (Mac) or Ctrl+R (Win). Open DevTools > Application > Storage.
**Expected:** History section shows empty-state hint after reload. Local Storage and Session Storage contain no run data or prompt data.
**Why human:** Requires browser DevTools inspection.

### 7. Long response scrolls without breaking aside width

**Test:** Run a prompt that generates a long response (e.g. "Write a 500-word essay on snails"). Expand the history entry.
**Expected:** Response text scrolls vertically inside the max-h-32 box. The aside remains at w-80 with no horizontal overflow.
**Why human:** Visual layout check requiring actual content.

### 8. Error state renders correctly inside expanded view

**Test:** Set an invalid API key for one provider. Click Run. Expand the failed entry in history.
**Expected:** The errored panel shows red error text (`text-red-400`), not a response box.
**Why human:** Requires triggering a real API error at runtime.

---

## Summary

All nine automated must-haves pass static code verification:

- The data flow from `RUN_COMPLETE` reducer through `state.runs` to `<HistoryPanel>` to `<HistoryItem>` is fully wired.
- The RUN_COMPLETE reducer correctly prepends so no sort is needed in the UI.
- HistoryItem owns its own `useState(false)` — expand state is not lifted.
- Score badges are guarded with `p.score !== null` in both collapsed and expanded views.
- HistoryItem reads exclusively from the `run: Run` prop; it never imports or reads from `state` or `panelResults`, making history snapshots structurally immutable.
- No localStorage, sessionStorage, or IndexedDB writes exist anywhere in the history subsystem.
- Empty-state branch is present in HistoryPanel.
- Both components are default-exported and meet minimum line counts (HistoryItem: 100 lines, HistoryPanel: 24 lines).

Eight of the nine truths also require human runtime confirmation, most critically truth #6 (snapshot immutability) which must be manually tested with the live app to confirm no unexpected state coupling exists at runtime.

---

_Verified: 2026-05-13_
_Verifier: Claude (gsd-verifier)_
