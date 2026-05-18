---
phase: 07-ux-overhaul
plan: 01
subsystem: ui
tags: [react, tailwind, fixed-drawer, layout, history]

# Dependency graph
requires:
  - phase: 04-history-panel
    provides: HistoryPanel component consumed by HistoryDrawer
  - phase: 05-eval-export
    provides: exportRuns function wired to HistoryDrawer onExport prop
provides:
  - Fixed bottom drawer (HistoryDrawer, z-40) with sliding content panel and always-visible handle
  - Full-width page-level scrolling layout replacing fixed-height flex wrapper
  - SC11 input group (SharedInputs + Run/Clear wrapped in space-y-2)
affects:
  - 07-02 (provider color badges, panel header chips — assumes aside is gone)
  - 07-03 (copy button, diff mode — assumes free-height panels)
  - 07-04 (ApiKeySection popover — moves ApiKeySection from main to header)
  - 07-05 and later waves (focus overlay at z-50 references z-40 drawer layer)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Fixed bottom drawer via fixed bottom-0 inset-x-0; content div first in DOM, handle second so handle is viewport-bottom-pinned"
    - "max-h-[50vh] required on sliding content for translate-y-full to work (auto height = 0px translation)"
    - "div[role=button] handle containing nested <button> — avoids HTML interactive-inside-interactive violation"
    - "stopPropagation on nested Export button prevents drawer toggle"
    - "Escape key closes drawer via useEffect scoped to open===true"

key-files:
  created:
    - src/components/HistoryDrawer.tsx
  modified:
    - src/App.tsx

key-decisions:
  - "HistoryDrawer uses div[role=button] for handle (not <button>) to allow nested Export <button> without invalid HTML"
  - "max-h-[50vh] on content div is mandatory for translate-y-full slide animation to be visible"
  - "Content div comes before handle div in DOM — fixed bottom-0 pins last child to viewport bottom"
  - "ApiKeySection stays in main temporarily (Plan 07-04 moves it to header popover)"
  - "onExport wired as () => exportRuns(state.runs) inline in App.tsx"

patterns-established:
  - "Fixed overlay layers: z-40 drawer, z-50 focus overlay (planned for 07-05)"
  - "pb-20 on main provides 80px clearance so drawer handle never obscures bottom content"

# Metrics
duration: 2min
completed: 2026-05-18
---

# Phase 7 Plan 01: UX Overhaul - Layout Foundation Summary

**Fixed bottom history drawer (z-40, max-h-[50vh] sliding panel) replacing the inline aside, full-width page-level scrolling layout with pb-20 main, and SC11 input grouping**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-18T02:25:01Z
- **Completed:** 2026-05-18T02:26:47Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Created `HistoryDrawer.tsx`: fixed bottom drawer with content-first DOM order, max-h-[50vh] sliding panel, div[role=button] handle, nested Export button with stopPropagation, Escape-to-close
- Restructured `App.tsx`: removed `h-[calc(100vh-57px)]` flex wrapper and aside, main now scrolls at page level with pb-20 clearance, HistoryDrawer mounted after main
- Wrapped SharedInputs + Run/Clear row in `space-y-2` group (SC11 — tighter input area)

## Task Commits

1. **Task 1: Create HistoryDrawer component** - `687bbdf` (feat)
2. **Task 2: Restructure App.tsx layout** - `efe29e5` (feat)

**Plan metadata:** (see below)

## Files Created/Modified
- `src/components/HistoryDrawer.tsx` - Fixed bottom drawer wrapping HistoryPanel; always-visible handle with Export button; Escape to close
- `src/App.tsx` - Full-width scrolling layout; no fixed-height wrapper; HistoryDrawer mounted; SC11 input group

## Decisions Made
- Used `div[role=button]` for the handle instead of `<button>` — HTML forbids interactive elements nested inside `<button>`, and the Export control must be a real `<button>` for accessibility
- `max-h-[50vh]` is non-negotiable on the sliding content div — `translate-y-full` translates by 100% of the element height; if height is `auto` (0px at rest), translation is invisible
- Content div before handle div in DOM — because `fixed bottom-0` anchors the container, the last DOM child sits at the viewport bottom; the handle must be last
- `onExport` wired inline as `() => exportRuns(state.runs)` — keeps HistoryDrawer stateless about export logic
- `ApiKeySection` kept in `main` temporarily; Plan 07-04 will promote it to a header popover

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Layout foundation complete for all Phase 7 Wave 2+ plans
- `<aside>` is gone; page scrolls at body level; HistoryDrawer is mounted and functional
- Plan 07-02 can now add provider color badges and panel header chips (no layout conflicts)
- Plan 07-04 can now move ApiKeySection from main to header popover (line clearly marked in App.tsx)
- The z-40 drawer layer is established; Plan 07-05 focus overlay can use z-50 to sit above it

---
*Phase: 07-ux-overhaul*
*Completed: 2026-05-18*
