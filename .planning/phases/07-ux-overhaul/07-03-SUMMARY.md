---
phase: 07-ux-overhaul
plan: 03
subsystem: ui
tags: [react, sessionStorage, lucide-react, tailwind, accessibility]

# Dependency graph
requires:
  - phase: 07-01
    provides: layout stability — App.tsx restructured with space-y-2 wrapper around SharedInputs
provides:
  - Collapsible system prompt with session-persistent collapse state (SC1)
  - Compact inline temperature slider below user message (SC10)
affects: [any future plan touching SharedInputs.tsx]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - sessionStorage for intra-session UI state persistence (lazy useState initializer reads, useEffect writes)
    - aria-expanded + aria-controls pairing for accessible collapsible sections
    - ChevronRight rotation via conditional Tailwind class (rotate-90)

key-files:
  created: []
  modified:
    - src/components/SharedInputs.tsx

key-decisions:
  - "Collapsed by default: sessionStorage.getItem returns null on first load; null === 'true' is false — intentional default"
  - "Temperature slider moved inside user message div (not a sibling section) to keep it visually inline"
  - "Labeled 'Temp' not 'Temperature' to stay compact alongside w-32 slider"
  - "tabular-nums + w-6 text-right on value display prevents layout shift"

patterns-established:
  - "sessionStorage pattern: lazy useState initializer reads key, useEffect syncs on state change"

# Metrics
duration: 1min
completed: 2026-05-18
---

# Phase 7 Plan 03: Collapsible System Prompt + Inline Temperature Summary

**Collapsible system prompt (collapsed by default, sessionStorage-persistent) and compact w-32 inline temperature slider below the user message**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-05-18T02:30:23Z
- **Completed:** 2026-05-18T02:31:09Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- System prompt hidden on first load; one click reveals textarea and rotates chevron 90deg
- Collapse state persists within the browser session via `sessionStorage` key `promptlab.systemPromptOpen`
- Temperature slider is compact (w-32, ~128px) and sits inline below the user message textarea, not as a separate section
- Accessibility: `aria-expanded`, `aria-controls="system-prompt-textarea"`, and matching `id` on the textarea

## Task Commits

Each task was committed atomically:

1. **Task 1: Collapsible system prompt + compact inline temperature** - `06849fb` (feat)

**Plan metadata:** (follows in this commit)

## Files Created/Modified
- `src/components/SharedInputs.tsx` — Rewritten: collapsible system prompt with sessionStorage, ChevronRight toggle, inline temperature row

## Decisions Made
- Collapsed by default: `sessionStorage.getItem(STORAGE_KEY)` returns `null` on first visit; `null === 'true'` evaluates to `false`. Intentional — engineers see the comparison surface first.
- `STORAGE_KEY` constant (`'promptlab.systemPromptOpen'`) defined at module level (outside component) so it never changes between renders.
- Temperature slider placed inside the user message `<div>` (not a sibling `<div>`) so it renders directly below that textarea without extra vertical space.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- SC1 and SC10 complete; SharedInputs.tsx is stable for remaining Phase 7 plans
- No blockers

---
*Phase: 07-ux-overhaul*
*Completed: 2026-05-18*
