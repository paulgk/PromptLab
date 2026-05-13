---
phase: 03-api-integration
plan: 02
subsystem: ui
tags: [react, typescript, reducer, useReducer, tailwind, lucide]

# Dependency graph
requires:
  - phase: 03-01
    provides: PanelResult and Run types; callProvider dispatcher that always resolves
  - phase: 02-input-surface
    provides: useLabState hook, Panel.tsx, PanelGrid.tsx, RunButton.tsx skeletons
provides:
  - Extended LabState with isRunning, panelResults, and runs fields
  - RUN_START and RUN_COMPLETE reducer actions with exact payload shapes
  - Panel.tsx four-state UI (idle, loading, success, error) with typed error badges and token chips
  - PanelGrid.tsx threading per-panel result + isLoading to each Panel
  - RunButton.tsx onClick prop for wiring from App.tsx in Plan 03
affects: ["03-03", "04-history"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Reducer handles isLoading as derived state (isRunning && !result) rather than storing it"
    - "Block-scoped reducer case (RUN_COMPLETE) to prevent const leakage across switch cases"
    - "Pure presentational Panel.tsx — no useState, all state flows in via props"
    - "RUN_START clears panelResults atomically to prevent stale-result flash"

key-files:
  created: []
  modified:
    - src/hooks/useLabState.ts
    - src/components/Panel.tsx
    - src/components/PanelGrid.tsx
    - src/components/RunButton.tsx

key-decisions:
  - "isLoading is derived in PanelGrid (isRunning && !result), not stored in state"
  - "RUN_COMPLETE sets isRunning=false in same return as populating panelResults — no intermediate state"
  - "runs array prepends (newest first) to support reverse-chronological history panel in Phase 4"
  - "errorLabel helper is file-level (outside component) since it has no closure dependencies"

patterns-established:
  - "Panel state precedence: isLoading → !result → error → success (each branch returns early)"
  - "Per-panel loading detection: isRunning && !result — panel transitions to loaded as soon as its result arrives"

# Metrics
duration: 2min
completed: 2026-05-13
---

# Phase 3 Plan 02: Run State + Panel UI Summary

**Reducer extended with isRunning/panelResults/runs and two new actions; Panel.tsx renders all four response states with typed error badges and token chips.**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-13T11:15:14Z
- **Completed:** 2026-05-13T11:16:58Z
- **Tasks:** 3 completed
- **Files modified:** 4

## Accomplishments

- `useLabState` now exposes `isRunning`, `panelResults`, and `runs` — the complete state shape Plan 03 needs to orchestrate a run
- Panel.tsx is a pure presentational component that renders four mutually exclusive states: idle placeholder, spinner with "Running..." text, success view with response text + latency/token chips, and typed error badge with message
- PanelGrid.tsx derives `isLoading` per panel and threads both `result` and `isLoading` down to each Panel; RunButton.tsx gains an optional `onClick` prop

## New LabState Shape

```typescript
export interface LabState {
  systemPrompt: string
  userMessage: string
  panels: PanelConfig[]
  apiKeys: ApiKeys
  isRunning: boolean
  panelResults: Record<string, PanelResult>  // keyed by panel.id
  runs: Run[]                                 // newest first (prepend)
}
```

## New Actions

**RUN_START** — no payload
```typescript
{ type: 'RUN_START' }
```
Sets `isRunning: true` and clears `panelResults: {}` atomically. Stale results from the previous run vanish the instant Run is clicked.

**RUN_COMPLETE** — carries the completed Run record
```typescript
{ type: 'RUN_COMPLETE'; run: Run }
```
Sets `isRunning: false`, builds a `Record<string, PanelResult>` from `run.panels`, and prepends the Run to `runs`. All three state fields update in one return — no intermediate "results in, but still running" state is possible.

## Panel.tsx State Precedence

The four states are mutually exclusive. `renderBody()` uses early returns in this exact order:

1. **`isLoading`** — checked first. A panel can have `result` from a prior run while `isRunning` is true (if the new run result comes in mid-render), but `RUN_START` clears `panelResults` atomically so `!result` will also be true during the new run. Checking `isLoading` first guarantees the spinner shows for the current run even if a stale result somehow existed.
2. **`!result`** — idle placeholder. No run has completed yet for this panel.
3. **`result.status === 'error'`** — error badge with `errorLabel(result.errorType)` and `result.errorMessage`.
4. **Implicit success** — response text in a scrollable area (`max-h-64 overflow-y-auto`) plus latency ms, input token, and output token chips.

## isLoading Derivation in PanelGrid.tsx

```typescript
const result = panelResults[panel.id]
const isLoading = isRunning && !result
```

A panel is loading iff a run is in flight AND no result has been recorded for it yet. Because `RUN_START` clears `panelResults` entirely, every panel starts as `isLoading: true` at run start. As each panel's result arrives (in Plan 03, via `RUN_COMPLETE`), its `isLoading` flips to false automatically.

## Expected Interim TypeScript Error State

After Task 3, `src/App.tsx` has one TypeScript error:

```
src/App.tsx(27,12): error TS2739: Type '{ panels: PanelConfig[]; ... }' is missing the following properties from type 'Props': panelResults, isRunning
```

This is the expected interim state. App.tsx still passes only the original three props to `<PanelGrid>` and uses `<RunButton disabled />` without `onClick`. **Plan 03 (App.tsx orchestration) will fix this** by:
- Passing `panelResults={state.panelResults}` and `isRunning={state.isRunning}` to `<PanelGrid>`
- Wiring `onClick` on `<RunButton>` to the run orchestration function
- Dispatching `RUN_START` and `RUN_COMPLETE` after calling `callProvider`

All four modified files compile clean in isolation. The single error is strictly localized to App.tsx.

## Task Commits

1. **Task 1: Extend useLabState with run state and RUN_START/RUN_COMPLETE actions** — `b4a685e` (feat)
2. **Task 2: Update Panel.tsx with idle/loading/success/error render states** — `49aa687` (feat)
3. **Task 3: Update PanelGrid to thread result/isLoading and add onClick to RunButton** — `80bb50e` (feat)

## Files Modified

- `src/hooks/useLabState.ts` — Added `isRunning`, `panelResults`, `runs` to LabState; added `RUN_START` and `RUN_COMPLETE` to LabAction union; added two reducer cases
- `src/components/Panel.tsx` — Added `result` and `isLoading` props; added `renderBody()` helper with four-state logic; added file-level `errorLabel()` helper; added Loader2 and AlertCircle icon imports
- `src/components/PanelGrid.tsx` — Added `panelResults` and `isRunning` props; derives `isLoading` per panel; passes `result` and `isLoading` to each Panel
- `src/components/RunButton.tsx` — Added optional `onClick` prop wired to button's `onClick` handler

## Decisions Made

- **isLoading derived, not stored:** Storing `isLoading` per panel in the reducer would require a separate action to set it, creating an intermediate state window. Deriving it in PanelGrid from `isRunning && !result` eliminates that complexity.
- **RUN_COMPLETE sets isRunning=false in same return:** Prevents any render cycle where results are visible but `isRunning` is still true (which would show spinner over a completed result).
- **runs prepend:** `[action.run, ...state.runs]` ensures the history panel in Phase 4 gets reverse-chronological order without a sort.
- **errorLabel outside component:** The helper has no closure dependencies (no props, no state), so placing it at file scope is idiomatic and avoids re-creation on every render.

## Deviations from Plan

None — plan executed exactly as written.

## Next Phase Readiness

Plan 03 can now:
1. Import `callProvider` from `src/lib/api.ts`
2. Dispatch `RUN_START` before `Promise.all` over panels
3. Construct a `Run` record from results
4. Dispatch `RUN_COMPLETE` with the Run
5. Fix App.tsx to pass `panelResults` and `isRunning` to PanelGrid and wire RunButton's onClick

No architectural changes needed. The state machine and UI are fully ready.
