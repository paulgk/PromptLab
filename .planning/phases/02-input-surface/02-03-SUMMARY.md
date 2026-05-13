---
phase: 02-input-surface
plan: 03
subsystem: ui
tags: [react, tailwind, typescript, composition, dispatch, useReducer]

# Dependency graph
requires:
  - phase: 02-01
    provides: useLabState hook, LabState, LabAction union, useReducer reducer, all 6 action types
  - phase: 02-02
    provides: SharedInputs, RunButton, Panel, PanelGrid, ApiKeySection presentational components
provides:
  - src/App.tsx composed input surface — useLabState wired to all 5 Phase 2 components
  - All 6 action types dispatched from App.tsx to reducer
  - Dark-themed layout shell (header + main + aside) preserved from Phase 1
  - Human-verified interactive input surface (all 17 checkpoint checks passed)
affects: [03-api-integration, useLabState onRun handler, RunButton onClick wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Unidirectional data flow: state down via props, actions up via dispatch callbacks"
    - "Inline arrow callbacks passed as props: onXxx={v => dispatch({ type: '...', ...v })}"
    - "RunButton disabled placeholder: no onClick in Phase 2; Phase 3 owns the onRun wiring"

key-files:
  created: []
  modified:
    - src/App.tsx

key-decisions:
  - "All dispatch callbacks are inline arrow functions in JSX — no intermediate handler variables"
  - "RunButton rendered with disabled prop only — no onClick until Phase 3 wires useLabState onRun"
  - "History heading placeholder kept in aside — Phase 4 will fill it in"

patterns-established:
  - "App.tsx is the sole dispatch site — components receive only data + callbacks, never dispatch directly"
  - "Layout composition: main column = SharedInputs + RunButton + PanelGrid; aside = ApiKeySection + History placeholder"

# Metrics
duration: ~5min (including human verification)
completed: 2026-05-13
---

# Phase 2 Plan 03: App Composition Summary

**App.tsx composed with useLabState dispatching all 6 action types to 5 presentational components; all 17 human-verification checks passed confirming CONF-01/02/03/05/06 requirements**

## Performance

- **Duration:** ~5 min (including human checkpoint verification)
- **Started:** 2026-05-13
- **Completed:** 2026-05-13
- **Tasks:** 1 auto task + 1 human-verify checkpoint
- **Files modified:** 1 (src/App.tsx rewrite)

## Accomplishments

- App.tsx rewritten to compose useLabState with all 5 Phase 2 components
- All 6 action types dispatched — SET_SYSTEM_PROMPT, SET_USER_MESSAGE, ADD_PANEL, REMOVE_PANEL, SET_PANEL_MODEL, SET_API_KEY
- Phase 1 layout shell (dark header + flex split + main + aside) preserved exactly
- Human checkpoint: all 17 verification checks passed (approved)
- Phase 2 requirements CONF-01, CONF-02, CONF-03, CONF-05, CONF-06 confirmed observably satisfied

## Task Commits

1. **Task 1: Rewrite App.tsx to compose the input surface** — `57d78bc` (feat)

**Plan metadata:** _(this commit)_ (docs: complete plan)

## Dispatch Wiring — App.tsx to Components

All dispatch calls are inline arrow functions in JSX. The table below maps each action type to its component and the prop that carries the callback.

| Action Type | Component | Prop | Payload |
|-------------|-----------|------|---------|
| `SET_SYSTEM_PROMPT` | `<SharedInputs>` | `onSystemPromptChange` | `{ type, value: v }` |
| `SET_USER_MESSAGE` | `<SharedInputs>` | `onUserMessageChange` | `{ type, value: v }` |
| `ADD_PANEL` | `<PanelGrid>` | `onAddPanel` | `{ type }` (no payload) |
| `REMOVE_PANEL` | `<PanelGrid>` | `onRemovePanel` | `{ type, panelId: id }` |
| `SET_PANEL_MODEL` | `<PanelGrid>` | `onChangeModel` | `{ type, panelId: id, modelId }` |
| `SET_API_KEY` | `<ApiKeySection>` | `onSetKey` | `{ type, provider, value }` |

`RunButton` receives only `disabled={true}` — no dispatch. Phase 3 will add `onClick={() => dispatch({ type: 'RUN' })}` or equivalent when the `onRun` handler is wired from useLabState.

## Layout Structure

```
App
└── div.min-h-screen.bg-gray-950
    ├── header.border-b.border-gray-800          "PromptLab"
    └── div.flex.h-[calc(100vh-57px)]
        ├── main.flex-1.overflow-y-auto          (main column)
        │   ├── <SharedInputs>                   CONF-01, CONF-02
        │   ├── <RunButton disabled />            Phase 3 placeholder
        │   └── <PanelGrid>                      CONF-03, CONF-06
        └── aside.w-80.border-l.bg-gray-900/50   (right sidebar)
            ├── <ApiKeySection>                  CONF-05
            └── h2 "History"                     Phase 4 placeholder
```

## Phase 2 Requirements → Verified Behaviors

| Req | Description | Verified Check(s) | Result |
|-----|-------------|-------------------|--------|
| CONF-01 | System prompt textarea, controlled, updates state on change | Check 3: typed characters appear; resize handle works | PASS |
| CONF-02 | User message textarea, controlled, updates state on change | Check 4: same behavior; independent resize | PASS |
| CONF-03 | Each panel has independent model selector (6 options); changing one doesn't affect others | Checks 6, 7: exactly 6 options, no Gemini 1.5; panel 1 change doesn't affect panel 2 | PASS |
| CONF-05 | 3 API key fields with show/hide toggle and per-field session-only notice; no storage | Checks 12–15: 3 labeled fields, password dots, eye toggle reveals, independent per field; Check 16: storage empty | PASS |
| CONF-06 | Add Panel / Remove Panel with minimum 1 panel enforced; responsive grid | Checks 5, 8–11: starts at 2, add works, remove works, X hidden at 1 panel, grid reflows | PASS |

## Human Checkpoint: All 17 Checks Passed

**Status: APPROVED**

All 17 checks from Task 2 (checkpoint:human-verify) confirmed passing:

1. Header reads "PromptLab"; sidebar shows "API Keys" and "History" headings
2. Run button visibly disabled (greyed out, cursor-not-allowed on hover)
3. System Prompt textarea accepts input; resize handle works
4. User Message textarea accepts input; independent resize
5. App starts with exactly 2 panels
6. Panel model dropdown has exactly 6 options (no Gemini 1.5 entries)
7. Changing panel 1 model does not affect panel 2
8. Add Panel button adds a third panel
9. Grid reflows correctly: 3-col at xl+, 2-col at md–xl, 1-col below md
10. Remove panel works; X hidden when only 1 panel remains
11. Add Panel after removal restores X buttons on all panels
12. Sidebar shows Anthropic, OpenAI, Google key fields with session notice
13. Typing in Anthropic field shows dots; OpenAI and Google unaffected
14. Eye toggle on Anthropic reveals plain text; second click returns to dots
15. Show/hide toggles are independent across all three key fields
16. Browser DevTools: LocalStorage and SessionStorage both empty
17. Browser console: no errors or warnings

## Files Created/Modified

- `src/App.tsx` — Rewritten: useLabState + all 5 Phase 2 components composed; 6 dispatch callbacks wired; Phase 1 layout preserved

## Decisions Made

- All dispatch callbacks are inline arrow functions in JSX rather than named handler variables — keeps the wiring co-located with the JSX, readable at a glance
- RunButton carries only `disabled` — no onClick; Phase 3 owns the onRun wiring once useLabState exposes a run handler
- History `<h2>` placeholder retained in aside — Phase 4 will replace it with real run history

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Phase 3 Handoff Note

`<RunButton disabled />` is an intentional placeholder. Phase 3 (API Integration) will:
1. Add a `run()` function (or `onRun` dispatch) to `useLabState`
2. Replace `<RunButton disabled />` with `<RunButton onClick={onRun} disabled={isRunning} />`
3. Implement `Promise.all` fan-out across all N panels using per-provider SDK clients

The panel response area (`h-32` placeholder div inside `<Panel>`) is ready to receive real response content once Phase 3 wires it up.

## Next Phase Readiness

- Phase 2 complete: all 5 CONF requirements satisfied and human-verified
- Phase 3 (API Integration) can start immediately
- No blockers

---
*Phase: 02-input-surface*
*Completed: 2026-05-13*
