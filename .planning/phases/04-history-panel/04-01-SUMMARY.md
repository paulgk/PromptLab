---
phase: 04-history-panel
plan: 01
subsystem: ui
tags: [react, typescript, tailwind, history, expand-collapse]

# Dependency graph
requires:
  - phase: 03-api-integration
    provides: Run record with immutable panels snapshot written to state.runs by RUN_COMPLETE reducer
provides:
  - HistoryPanel component rendering list of Run records (empty state or reverse-chron list)
  - HistoryItem component with independent expand/collapse toggle showing immutable run snapshots
  - App.tsx aside slot wired to render HistoryPanel with state.runs
affects: [05-scoring, 06-export]

# Tech tracking
tech-stack:
  added: []
  patterns: [immutable snapshot read pattern (run.panels not state.panelResults), independent per-item useState toggle]

key-files:
  created:
    - src/components/HistoryItem.tsx
    - src/components/HistoryPanel.tsx
  modified:
    - src/App.tsx

key-decisions:
  - "HistoryItem reads exclusively from run.panels — never state.panelResults"
  - "Each HistoryItem owns its own open/closed useState — no lifted expand state"
  - "HistoryPanel does NOT reverse runs — reducer already prepends newest first"
  - "Score badge guard (p.score !== null) in both collapsed and expanded views — Phase 4 never renders score text"

patterns-established:
  - "Snapshot immutability pattern: history components read from run.panels (frozen at click-time), never from live state"
  - "Independent toggle pattern: each list item manages its own open/closed state via local useState"

# Metrics
duration: 8min
completed: 2026-05-13
---

# Phase 4 Plan 1: History Panel Summary

**Read-only history panel with per-run expand/collapse showing immutable input/output snapshots — session-only, no persistence**

## Performance

- **Duration:** ~8 min
- **Started:** 2026-05-13T14:01:56Z
- **Completed:** 2026-05-13T14:09:00Z
- **Tasks:** 3 (Task 4 is human-verify checkpoint)
- **Files modified:** 3

## Accomplishments
- HistoryItem component: collapsed preview (time, message truncation, model badges) + expandable detail (system prompt, user message, temperature, per-panel responses)
- HistoryPanel component: empty-state hint or reverse-chronological list via runs.map
- App.tsx aside slot wired with `<HistoryPanel runs={state.runs} />`

## Task Commits

Each task was committed atomically:

1. **Task 1: HistoryItem component** - `6e4807d` (feat)
2. **Task 2: HistoryPanel component** - `7b80953` (feat)
3. **Task 3: App.tsx wiring** - `1e62b51` (feat)

**Plan metadata:** docs commit pending after human verification

## Human Checkpoint Results

All 12 checks passed (approved 2026-05-13).

**Check 1 — Empty state:** "No runs yet. Hit Run to start comparing." shown before any run.
**Check 2 — First run appears:** History entry appears immediately after run completes.
**Check 3 — Reverse-chronological order:** Second run appears at top.
**Check 4 — Multi-model badges:** Two-panel run shows two model badges.
**Check 5 — Collapsed shows preview only:** No response text visible in collapsed state.
**Check 6 — Expand reveals snapshot:** System Prompt, User Message, Temperature: 0, per-panel responses present.
**Check 7 — Snapshot immutability (critical):** Editing textarea after run does NOT alter expanded history entry.
**Check 8 — Multiple items expanded simultaneously:** Both entries remain open.
**Check 9 — Click toggles closed:** Entry collapses correctly.
**Check 10 — Session-only / refresh clears:** Reload shows empty state; no localStorage/sessionStorage entries.
**Check 11 — Long response scrolls:** Response scrolls in max-h-32 box; aside stays w-80.
**Check 12 — Error display:** Errored panel shows red error text in expanded view.

## Files Created/Modified
- `src/components/HistoryItem.tsx` - Expand/collapse history entry reading immutably from run.panels
- `src/components/HistoryPanel.tsx` - Empty-state or list container, no sort (reducer maintains order)
- `src/App.tsx` - Added HistoryPanel import and JSX inside aside History block

## Decisions Made
- HistoryItem reads exclusively from run.panels (never state.panelResults) — enforces HIST-03 immutability guarantee
- Each HistoryItem owns its own useState toggle — satisfies HIST-02 "multiple items expanded simultaneously"
- HistoryPanel does NOT reverse the runs array — reducer already prepends on RUN_COMPLETE, so array is newest-first
- Score badge guard `p.score !== null` applied in both collapsed and expanded views — Phase 5 scoring will render without any code changes here

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- History panel is complete and ready for Phase 5 (Scoring) to add score values
- Score badge rendering is already guarded by `p.score !== null` — Phase 5 only needs to dispatch score updates to the Run record, and badges will appear automatically
- No blockers
