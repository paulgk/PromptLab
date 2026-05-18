---
phase: 07-ux-overhaul
plan: "04"
subsystem: ui
tags: [react, popover, typescript, jsx-augmentation, api-keys]

requires:
  - phase: 07-01
    provides: ApiKeySection parked at top of main as temporary placeholder

provides:
  - Native HTML popover wrapping ApiKeySection in header (ApiKeyPopover.tsx)
  - React JSX type augmentation for popover/popovertarget attributes
  - API keys removed from main layout; accessible only via header button

affects:
  - 07-05-diff (header layout now flex justify-between; popover in top-layer)
  - 07-06-focused-view (same header structure)

tech-stack:
  added: []
  patterns:
    - "Native HTML popover API (popover=auto) for zero-JS light-dismiss overlays"
    - "vite-env.d.ts ES module augmentation pattern for extending React JSX attribute types"
    - "popovertarget attribute wiring for declarative toggle without onClick handlers"

key-files:
  created:
    - src/components/ApiKeyPopover.tsx
  modified:
    - src/vite-env.d.ts
    - src/App.tsx

key-decisions:
  - "Native popover API over headless-ui/radix: zero JS, browser top-layer rendering avoids z-index wars with HistoryDrawer"
  - "vite-env.d.ts import 'react' required to make declare module perform augmentation, not redeclaration"
  - "No JS positioning library: browser default centering acceptable for v1"

patterns-established:
  - "vite-env.d.ts as the correct location for React JSX type augmentation in this project"
  - "popovertarget + popover=auto for declarative native overlay toggling"

duration: 3min
completed: 2026-05-18
---

# Phase 7 Plan 04: API Keys Header Popover Summary

**API key fields moved from main layout into a native HTML popover triggered by a KeyRound "API Keys" button in the header, using browser-native light-dismiss with zero JS**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-05-18T00:13:54Z
- **Completed:** 2026-05-18T00:16:03Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- Augmented React JSX types so `popover`, `popovertarget`, and `popovertargetaction` attributes type-check without error
- Created `ApiKeyPopover.tsx` with a trigger button and a `popover="auto"` panel wrapping the unchanged `ApiKeySection`
- Updated `App.tsx` header to `flex justify-between`, mounting `ApiKeyPopover` on the right and removing the parked `ApiKeySection` from `<main>`

## Task Commits

Each task was committed atomically:

1. **Task 1: Augment React JSX types for native popover attributes** - `54993cb` (chore)
2. **Task 2: Create ApiKeyPopover component** - `a903b1f` (feat)
3. **Task 3: Update App.tsx — mount ApiKeyPopover in header, remove parked ApiKeySection** - `1f22f44` (feat)

## Files Created/Modified

- `src/vite-env.d.ts` - Added ES module import + declare module augmentation for popover/popovertarget JSX attributes
- `src/components/ApiKeyPopover.tsx` - Header trigger button + native popover panel containing ApiKeySection
- `src/App.tsx` - Header now flex justify-between with ApiKeyPopover; ApiKeySection import removed; parked section removed from main

## Decisions Made

- **Native popover API** over a JS-based solution (e.g., radix Popover): the browser's `popover="auto"` provides light-dismiss (Escape + outside click) and renders in the top-layer, above all z-index stacking contexts including the HistoryDrawer. No positioning library needed.
- **`import 'react'` in vite-env.d.ts** is mandatory: without it the file is an ambient script, and `declare module 'react'` creates a new ambient module instead of augmenting the existing one.
- **Browser default centering** for the popover panel is acceptable for v1; no `@floating-ui` or Popper added.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The only expected intermediate state was IDE diagnostics after swapping the import but before replacing the JSX, which resolved immediately in the same edit pass.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Header is now `flex items-center justify-between`; future plans adding more header items can extend the right side naturally
- `ApiKeySection` is exclusively owned by `ApiKeyPopover`; no other component imports it
- Native popover renders in browser top-layer — no z-index conflicts with HistoryDrawer or any future overlay

---
*Phase: 07-ux-overhaul*
*Completed: 2026-05-18*
