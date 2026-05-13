---
phase: 02-input-surface
plan: 01
subsystem: ui
tags: [react, typescript, reducer, state-management, llm-models]

# Dependency graph
requires:
  - phase: 01-shell-infrastructure
    provides: TypeScript project with Vite, React, Tailwind v4, and type scaffolding in src/types/index.ts
provides:
  - Updated ModelId union with gemini-2.5-pro and gemini-2.5-flash (replaces 1.5 variants)
  - MODEL_CONFIGS record as single source of truth for model→provider→label mapping
  - MODEL_IDS array, DEFAULT_MODEL_ID constant, and getProvider() helper
  - useLabState hook with useReducer backing entire input surface state
  - LabState and LabAction types exported for component use
affects:
  - 02-input-surface (plans 02+)
  - 03-api-integration
  - 04-run-execution

# Tech tracking
tech-stack:
  added: []
  patterns:
    - useReducer for all input surface state (not useState scattered across components)
    - crypto.randomUUID() for panel IDs — called in reducer, never in JSX
    - MODEL_CONFIGS as single source of truth — all provider/label lookups go through it
    - import type for type-only imports throughout

key-files:
  created:
    - src/constants/models.ts
    - src/hooks/useLabState.ts
  modified:
    - src/types/index.ts

key-decisions:
  - "gemini-2.5-pro and gemini-2.5-flash replace the 1.5 variants — 2.5 are the current GA models"
  - "MODEL_CONFIGS is the single source of truth — no inline provider maps anywhere else in the codebase"
  - "Minimum 1 panel enforced in reducer: REMOVE_PANEL returns unchanged state when panels.length <= 1"
  - "Panel IDs generated via crypto.randomUUID() inside makePanel() — never generated in JSX render path"
  - "SET_PANEL_MODEL updates both modelId AND provider atomically — they cannot drift out of sync"

patterns-established:
  - "constants/models.ts: All model metadata lives here; components import MODEL_CONFIGS, MODEL_IDS, DEFAULT_MODEL_ID, getProvider"
  - "hooks/useLabState.ts: useReducer pattern — dispatch LabAction to update LabState; no local state in child components for shared state"

# Metrics
duration: 2min
completed: 2026-05-13
---

# Phase 2 Plan 01: State Foundation Summary

**useReducer-backed state hook with MODEL_CONFIGS as single source of truth, updated to Gemini 2.5 model IDs**

## Performance

- **Duration:** 2 min
- **Started:** 2026-05-13T02:18:32Z
- **Completed:** 2026-05-13T02:20:09Z
- **Tasks:** 3
- **Files modified:** 3 (1 modified, 2 created)

## Accomplishments
- Eradicated gemini-1.5-* from the codebase entirely; ModelId union now uses gemini-2.5-pro and gemini-2.5-flash
- Created MODEL_CONFIGS as the single authoritative record mapping each of the 6 model IDs to provider and display label
- Built useLabState hook backed by useReducer with 6 action types, minimum-panel guard, and UUID-based panel IDs

## Task Commits

Each task was committed atomically:

1. **Task 1: Update ModelId union to Gemini 2.5** - `80434ea` (feat)
2. **Task 2: Add MODEL_CONFIGS constant module** - `8ca3a60` (feat)
3. **Task 3: Add useLabState hook with useReducer** - `63c3387` (feat)

## Files Created/Modified
- `src/types/index.ts` - ModelId union updated: gemini-1.5-pro/flash replaced with gemini-2.5-pro/flash
- `src/constants/models.ts` - New: MODEL_CONFIGS record, MODEL_IDS array, DEFAULT_MODEL_ID, getProvider() helper
- `src/hooks/useLabState.ts` - New: useLabState(), LabState interface, LabAction union type, labReducer

## New Exports Reference

### src/types/index.ts
- `ModelId` — union of 6 model IDs: `'claude-sonnet-4-5' | 'claude-haiku-4-5' | 'gpt-4o' | 'gpt-4o-mini' | 'gemini-2.5-pro' | 'gemini-2.5-flash'`
- (all other exports unchanged: Provider, PanelConfig, PanelResult, Run, ApiKeys)

### src/constants/models.ts
- `ModelConfig` — interface `{ provider: Provider; label: string }`
- `MODEL_CONFIGS` — `Record<ModelId, ModelConfig>` with all 6 entries
- `MODEL_IDS` — `ModelId[]` array (Object.keys of MODEL_CONFIGS)
- `DEFAULT_MODEL_ID` — `'claude-sonnet-4-5'`
- `getProvider(modelId: ModelId): Provider`

### src/hooks/useLabState.ts
- `LabState` — `{ systemPrompt: string; userMessage: string; panels: PanelConfig[]; apiKeys: ApiKeys }`
- `LabAction` — discriminated union (6 types, see below)
- `useLabState()` — returns `[LabState, Dispatch<LabAction>]`

## Reducer Action Shapes (for Plan 02 components)

```typescript
// Shared text fields
{ type: 'SET_SYSTEM_PROMPT'; value: string }
{ type: 'SET_USER_MESSAGE'; value: string }

// Panel management
{ type: 'ADD_PANEL' }                                         // appends panel with DEFAULT_MODEL_ID
{ type: 'REMOVE_PANEL'; panelId: string }                     // no-op if panels.length <= 1

// Panel model selection
{ type: 'SET_PANEL_MODEL'; panelId: string; modelId: ModelId } // updates modelId + provider atomically

// API key management
{ type: 'SET_API_KEY'; provider: Provider; value: string }
```

## Initial State

- `systemPrompt`: `''`
- `userMessage`: `''`
- `panels`: 2 panels, both using `DEFAULT_MODEL_ID` (`'claude-sonnet-4-5'`), each with a UUID from `crypto.randomUUID()`
- `apiKeys`: `{ anthropic: '', openai: '', google: '' }`

## Gemini 1.5 Eradication Confirmed

`grep -rn "gemini-1.5" src/` returns no matches. All occurrences of `gemini-1.5-pro` and `gemini-1.5-flash` have been replaced throughout the codebase.

## Decisions Made
- gemini-2.5-pro and gemini-2.5-flash are the current GA models — 1.5 variants removed
- MODEL_CONFIGS is the single source of truth for all model metadata — no inline mappings elsewhere
- Minimum 1 panel enforced at reducer level, not in UI — UI never needs to validate this
- Panel IDs generated in makePanel() (called from reducer), never during React rendering

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- State foundation complete; Plan 02 components can import `useLabState` from `src/hooks/useLabState`
- Components dispatch `LabAction` types documented above — no guesswork on action shapes
- MODEL_CONFIGS and MODEL_IDS available for populating model selector dropdowns
- No blockers for Plan 02

---
*Phase: 02-input-surface*
*Completed: 2026-05-13*
