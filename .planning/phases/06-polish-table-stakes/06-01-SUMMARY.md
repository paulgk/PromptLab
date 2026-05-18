---
phase: 06-polish-table-stakes
plan: 01
subsystem: state+api+ui
tags: [react, typescript, tailwind, temperature, keyboard-shortcut, clear-button]

# Dependency graph
requires:
  - phase: 05-evaluation-export
    provides: full evaluation + export layer complete; App.tsx and useLabState.ts as base
provides:
  - temperature: number in LabState (default 0.7), SET_TEMPERATURE and CLEAR_INPUTS reducer actions
  - temperature parameter in callProvider + all 3 provider SDK calls (Anthropic/OpenAI top-level, Google inside config)
  - Temperature slider in SharedInputs.tsx (0.0–1.0, step 0.1, live display via toFixed(1))
  - handleRun as useCallback with temperature snapshot; document keydown listener (Cmd/Ctrl+Enter)
  - Clear button (RotateCcw icon) dispatching CLEAR_INPUTS — resets inputs only, preserves panels/apiKeys/history
affects: [07-*]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "handleRun as useCallback: deps [canRun, state.isRunning, state.systemPrompt, state.userMessage, state.temperature, state.apiKeys, state.panels, dispatch]"
    - "Keyboard shortcut: useEffect([handleRun]) document.addEventListener keydown, (e.metaKey||e.ctrlKey)&&e.key==='Enter'"
    - "accent-blue-500 for range input styling: @tailwindcss/forms does not style input[type=range]"
    - "parseFloat(e.target.value) required: e.target.value is always a string"
    - "CLEAR_INPUTS resets systemPrompt/userMessage/temperature only — panels, apiKeys, isRunning, panelResults, runs preserved"
    - "Google temperature inside config:{}, NOT top-level — differs from Anthropic and OpenAI"

key-files:
  created: []
  modified:
    - src/hooks/useLabState.ts
    - src/lib/api.ts
    - src/components/SharedInputs.tsx
    - src/App.tsx

key-decisions:
  - "temperature default 0.7: reasonable creative midpoint; matches common playground defaults"
  - "CLEAR_INPUTS preserves panels and apiKeys: Clear is for input content only, not configuration"
  - "handleRun useCallback: required so keydown useEffect does not capture stale closure"
  - "Google temperature in config not top-level: verified against @google/genai v2 SDK API shape"

patterns-established:
  - "useCallback + useEffect([handler]) pattern for document-level keyboard shortcuts"

# Metrics
duration: ~30min
completed: 2026-05-18
---

# Phase 6 Plan 01: Polish + Table Stakes Summary

**Temperature slider, Cmd/Ctrl+Enter shortcut, and Clear button — Phase 6 complete**

## Performance

- **Duration:** ~30 min
- **Started:** 2026-05-18
- **Completed:** 2026-05-18
- **Tasks:** 4 (3 code + 1 human-verify)
- **Files modified:** 4

## Accomplishments

- `src/hooks/useLabState.ts`: Added `temperature: number` to `LabState`, `SET_TEMPERATURE` and `CLEAR_INPUTS` to `LabAction`, `temperature: 0.7` to `initialState`, and both reducer cases. `CLEAR_INPUTS` resets systemPrompt, userMessage, temperature only.
- `src/lib/api.ts`: Added `temperature: number` as 5th parameter to `callProvider`, `callAnthropic`, `callOpenAI`, `callGoogle`. Passed to Anthropic and OpenAI at top level; to Google inside `config: {}`.
- `src/components/SharedInputs.tsx`: Added `temperature` and `onTemperatureChange` props; rendered `<input type="range">` (0.0–1.0, step 0.1, `accent-blue-500`) below User Message with value display via `toFixed(1)`.
- `src/App.tsx`: Converted `handleRun` to `useCallback`, added `temperature` snapshot and 5th arg to `callProvider`, added document `keydown` `useEffect([handleRun])` for Cmd/Ctrl+Enter shortcut, added Clear button (`RotateCcw` + `CLEAR_INPUTS`) next to Run button, passed temperature props to SharedInputs.

## Task Commits

1. **Task 1: State + API layer** — `1251b91`
2. **Task 2: Temperature slider in SharedInputs** — `d243aa6`
3. **Task 3: App.tsx wiring** — `e6db230`
4. **Task 4: Human verify** — approved by user

## Files Created/Modified

- `src/hooks/useLabState.ts` — temperature in LabState + 2 new reducer actions
- `src/lib/api.ts` — temperature parameter threaded to all 3 provider SDK calls
- `src/components/SharedInputs.tsx` — temperature range slider with live value display
- `src/App.tsx` — useCallback handleRun, keyboard shortcut useEffect, Clear button

## Decisions Made

- **CLEAR_INPUTS scope:** Resets only user-entered content (prompts + temp). Panel configuration and API keys are preserved — these are configuration, not input.
- **handleRun as useCallback:** Required so the keydown `useEffect` dep array contains a stable reference. Without it, every render would detach/re-attach the listener.
- **Google temperature placement:** Inside `config: {}` not at root of `generateContent()` call — matches `@google/genai` v2 SDK shape (verified in node_modules during research).
- **accent-blue-500:** `@tailwindcss/forms` skips `input[type=range]`; this Tailwind utility is the only way to style the track/thumb without custom CSS.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- Phase 6 all 3 requirements (CONF-04, EXEC-02, EXEC-03) delivered and human-verified
- Phase 7 (UX Overhaul) can proceed; no blockers
