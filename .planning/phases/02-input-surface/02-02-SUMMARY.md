---
phase: 02-input-surface
plan: 02
subsystem: ui
tags: [react, tailwind, typescript, lucide-react, presentational-components]

# Dependency graph
requires:
  - phase: 02-01
    provides: ModelId union, MODEL_CONFIGS, MODEL_IDS, PanelConfig, ApiKeys, Provider types from src/types/index.ts and src/constants/models.ts
provides:
  - SharedInputs — resize-y textareas for system prompt and user message
  - RunButton — disabled-state-aware submit button placeholder
  - Panel — model selector with conditional remove button, response placeholder
  - PanelGrid — responsive 1/2/3-col grid with Add Panel button
  - ApiKeySection — three independent show/hide API key fields with session notice
affects: [02-03, 03-api-integration, App.tsx wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Purely presentational components: all state and callbacks received via props, no direct hook imports"
    - "canRemove={panels.length > 1} as UI half of minimum-1-panel guard (reducer is authoritative)"
    - "key={panel.id} on stable UUID — never array index"
    - "Per-field useState(visible) in ApiKeyField — independent toggles within a single parent component"

key-files:
  created:
    - src/components/SharedInputs.tsx
    - src/components/RunButton.tsx
    - src/components/Panel.tsx
    - src/components/PanelGrid.tsx
    - src/components/ApiKeySection.tsx
  modified: []

key-decisions:
  - "No onClick on RunButton — Phase 2 placeholder; Phase 3 wires the handler"
  - "ApiKeyField is a module-private subcomponent (not exported) — only ApiKeySection is exported"
  - "resize-y on both textareas overrides @tailwindcss/forms default of resize:none"

patterns-established:
  - "Component props pattern: interface Props { ... } defined inline above each default export"
  - "All components accept only data + callback props — zero hook calls except useState for local UI state (ApiKeyField visibility)"

# Metrics
duration: 2min
completed: 2026-05-13
---

# Phase 2 Plan 02: Input Surface Components Summary

**Five purely presentational React components wiring Tailwind dark-theme UI to the useLabState hook interface: textareas, model selectors, API key fields with show/hide, and a responsive panel grid**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-13T02:22:08Z
- **Completed:** 2026-05-13T02:23:55Z
- **Tasks:** 3
- **Files modified:** 5 created

## Accomplishments

- SharedInputs and RunButton built — resize-y textareas confirmed, RunButton intentionally has no onClick (wired Phase 3)
- Panel and PanelGrid built — responsive 1/2/3-col grid, canRemove UI guard, stable UUID keys
- ApiKeySection built — independent show/hide toggles per field, autoComplete="off", no storage references

## Task Commits

1. **Task 1: SharedInputs + RunButton** — `3d43dc8` (feat)
2. **Task 2: Panel + PanelGrid** — `91aa925` (feat)
3. **Task 3: ApiKeySection** — `1e85003` (feat)

**Plan metadata:** _(this commit)_ (docs: complete plan)

## Prop Interfaces

**SharedInputs**
```tsx
interface Props {
  systemPrompt: string
  userMessage: string
  onSystemPromptChange: (v: string) => void
  onUserMessageChange: (v: string) => void
}
```

**RunButton**
```tsx
interface Props {
  disabled?: boolean
}
```

**Panel**
```tsx
interface Props {
  panel: PanelConfig
  canRemove: boolean
  onRemove: () => void
  onChangeModel: (modelId: ModelId) => void
}
```

**PanelGrid**
```tsx
interface Props {
  panels: PanelConfig[]
  onAddPanel: () => void
  onRemovePanel: (panelId: string) => void
  onChangeModel: (panelId: string, modelId: ModelId) => void
}
```

**ApiKeySection**
```tsx
interface Props {
  apiKeys: ApiKeys
  onSetKey: (provider: Provider, value: string) => void
}
```

## Files Created/Modified

- `src/components/SharedInputs.tsx` — Two resize-y textareas with labels for system prompt and user message
- `src/components/RunButton.tsx` — Full-width blue button, disabled opacity/cursor handling, no onClick (Phase 3)
- `src/components/Panel.tsx` — Model selector dropdown (6 options from MODEL_IDS), conditional X button, response placeholder
- `src/components/PanelGrid.tsx` — Responsive grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`) over Panel[], Add Panel button
- `src/components/ApiKeySection.tsx` — Three ApiKeyField instances (Anthropic/OpenAI/Google) with independent visibility toggles

## Layout Class Strings

- Grid columns: `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`
- Textarea resize override: `resize-y` (appears on both textareas in SharedInputs)

## Decisions Made

- RunButton carries no onClick — intentional Phase 2 placeholder; Phase 3 wires `onRun` callback from useLabState
- ApiKeyField is not exported — it is a private subcomponent used only by ApiKeySection; prevents misuse
- resize-y is required because @tailwindcss/forms sets `resize: none` by default; without it textareas are fixed-height

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Post-Task Verification Results

1. `npx tsc --noEmit` — 0 errors
2. `ls src/components/` — exactly 5 files: ApiKeySection.tsx, Panel.tsx, PanelGrid.tsx, RunButton.tsx, SharedInputs.tsx
3. `grep -rn "useLabState" src/components/` — no matches (purely presentational)
4. `grep -rn "localStorage|sessionStorage" src/components/` — no matches
5. `grep -rn "resize-y" src/components/SharedInputs.tsx` — 2 matches
6. `grep -rn "MODEL_IDS" src/components/Panel.tsx` — 2 matches (import + usage)
7. `npx vite build` — completed in 479ms, 0 errors

## Next Phase Readiness

- All 5 presentational components ready to be composed in App.tsx (plan 02-03)
- RunButton needs onClick wired from useLabState in Phase 3
- Panel response area (`h-32` placeholder div) is ready to receive real response content in Phase 3

---
*Phase: 02-input-surface*
*Completed: 2026-05-13*
