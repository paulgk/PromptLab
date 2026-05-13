# Phase 2: Input Surface - Research

**Researched:** 2026-05-13
**Domain:** React 19 state architecture, Tailwind v4 form components, LLM provider model IDs
**Confidence:** HIGH (stack is established from Phase 1; model IDs verified against live docs)

---

## Summary

Phase 2 builds the full input surface for PromptLab: shared prompts, N-panel model selectors, and API key fields. The stack is already installed (React 19, Tailwind v4 with @tailwindcss/forms, lucide-react). The main research questions are about state shape, MODEL_CONFIGS, component decomposition, textarea resize behavior, and current canonical model IDs.

The standard approach is `useReducer` in a dedicated `useLabState` hook extracted from App.tsx, with a discriminated-union action type. The hook lives in `src/hooks/useLabState.ts` and is the single source of truth for all Phase 2–6 state. Panels use `crypto.randomUUID()` IDs generated at creation time (not at render time) for React key stability.

**Primary recommendation:** Extract state into `useLabState` hook now. This eliminates props-drilling re-work when Phase 3 adds async dispatch patterns. The hook is a clean seam for testing and for adding `useTransition` in Phase 3.

---

## Standard Stack

### Core (already installed)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.1.0 | UI + hooks | Project baseline |
| TypeScript | 5.8.3 | Types | Project baseline |
| Tailwind CSS | 4.1.5 | Styling | Project baseline |
| @tailwindcss/forms | 0.5.10 | Form reset + overrides | Already in index.css |
| lucide-react | 0.511.0 | Icons (Eye, EyeOff, Plus, X) | Already installed |
| clsx + tailwind-merge | 2.1.1 + 3.3.0 | Conditional classes | Already installed |

### Not needed for Phase 2

No new dependencies are required. All needed packages are installed.

---

## Architecture Patterns

### Recommended Project Structure (Phase 2)

```
src/
├── hooks/
│   └── useLabState.ts       # useReducer + all state logic
├── components/
│   ├── SharedInputs.tsx     # system prompt + user message textareas
│   ├── PanelGrid.tsx        # grid wrapper + Add Panel button
│   ├── Panel.tsx            # single panel: model selector + remove button
│   ├── ApiKeySection.tsx    # 3 key fields + notices
│   └── RunButton.tsx        # non-functional placeholder button
├── constants/
│   └── models.ts            # MODEL_CONFIGS record
├── types/
│   └── index.ts             # (Phase 1 — do not modify)
├── App.tsx                  # thin shell: composes components, uses useLabState
├── index.css
└── main.tsx
```

### Pattern 1: useReducer in a dedicated hook

Extract `useReducer` into `src/hooks/useLabState.ts`. App.tsx calls the hook and passes state + dispatch down as props. This is the correct seam for Phase 3, which will add `useTransition` around the run dispatch.

```typescript
// src/hooks/useLabState.ts
import { useReducer } from 'react'
import { v4 as uuidv4 } from 'uuid' // NOT needed — use crypto.randomUUID()
import type { PanelConfig, ApiKeys, ModelId } from '../types'
import { DEFAULT_MODEL_ID } from '../constants/models'

export interface LabState {
  systemPrompt: string
  userMessage: string
  panels: PanelConfig[]
  apiKeys: ApiKeys
  // Phase 3 additions slot in here:
  // isRunning: boolean
  // runs: Run[]
}

export type LabAction =
  | { type: 'SET_SYSTEM_PROMPT'; value: string }
  | { type: 'SET_USER_MESSAGE'; value: string }
  | { type: 'ADD_PANEL' }
  | { type: 'REMOVE_PANEL'; panelId: string }
  | { type: 'SET_PANEL_MODEL'; panelId: string; modelId: ModelId }
  | { type: 'SET_API_KEY'; provider: 'anthropic' | 'openai' | 'google'; value: string }

function makePanel(modelId: ModelId = DEFAULT_MODEL_ID): PanelConfig {
  const providerMap: Record<ModelId, PanelConfig['provider']> = {
    'claude-sonnet-4-5': 'anthropic',
    'claude-haiku-4-5': 'anthropic',
    'gpt-4o': 'openai',
    'gpt-4o-mini': 'openai',
    'gemini-1.5-pro': 'google',
    'gemini-1.5-flash': 'google',
  }
  return { id: crypto.randomUUID(), modelId, provider: providerMap[modelId] }
}

const initialState: LabState = {
  systemPrompt: '',
  userMessage: '',
  panels: [makePanel(), makePanel()],  // starts with 2 panels
  apiKeys: { anthropic: '', openai: '', google: '' },
}

function labReducer(state: LabState, action: LabAction): LabState {
  switch (action.type) {
    case 'SET_SYSTEM_PROMPT':
      return { ...state, systemPrompt: action.value }
    case 'SET_USER_MESSAGE':
      return { ...state, userMessage: action.value }
    case 'ADD_PANEL':
      return { ...state, panels: [...state.panels, makePanel()] }
    case 'REMOVE_PANEL':
      if (state.panels.length <= 1) return state  // enforce minimum 1
      return { ...state, panels: state.panels.filter(p => p.id !== action.panelId) }
    case 'SET_PANEL_MODEL': {
      const providerMap: Record<ModelId, PanelConfig['provider']> = {
        'claude-sonnet-4-5': 'anthropic',
        'claude-haiku-4-5': 'anthropic',
        'gpt-4o': 'openai',
        'gpt-4o-mini': 'openai',
        'gemini-1.5-pro': 'google',
        'gemini-1.5-flash': 'google',
      }
      return {
        ...state,
        panels: state.panels.map(p =>
          p.id === action.panelId
            ? { ...p, modelId: action.modelId, provider: providerMap[action.modelId] }
            : p
        ),
      }
    }
    case 'SET_API_KEY':
      return { ...state, apiKeys: { ...state.apiKeys, [action.provider]: action.value } }
    default:
      return state
  }
}

export function useLabState() {
  return useReducer(labReducer, initialState)
}
```

**Phase 3 extension:** Add `isRunning: boolean` and `runs: Run[]` to `LabState` and new action types (`START_RUN`, `COMPLETE_PANEL`, `FAIL_PANEL`, `FINISH_RUN`). The reducer shape accommodates this without restructuring.

### Pattern 2: MODEL_CONFIGS constant

```typescript
// src/constants/models.ts
import type { ModelId, Provider } from '../types'

export interface ModelConfig {
  provider: Provider
  label: string
}

export const MODEL_CONFIGS: Record<ModelId, ModelConfig> = {
  'claude-sonnet-4-5': { provider: 'anthropic', label: 'Claude Sonnet 4.5' },
  'claude-haiku-4-5':  { provider: 'anthropic', label: 'Claude Haiku 4.5' },
  'gpt-4o':            { provider: 'openai',    label: 'GPT-4o' },
  'gpt-4o-mini':       { provider: 'openai',    label: 'GPT-4o mini' },
  'gemini-1.5-pro':    { provider: 'google',    label: 'Gemini 1.5 Pro' },
  'gemini-1.5-flash':  { provider: 'google',    label: 'Gemini 1.5 Flash' },
}

export const MODEL_IDS = Object.keys(MODEL_CONFIGS) as ModelId[]
export const DEFAULT_MODEL_ID: ModelId = 'claude-sonnet-4-5'

// Provider derivation helper — Phase 3 uses this to pick SDK
export function getProvider(modelId: ModelId): Provider {
  return MODEL_CONFIGS[modelId].provider
}
```

### Pattern 3: Panel grid with N-panel support

```tsx
// src/components/PanelGrid.tsx
import Panel from './Panel'
import type { PanelConfig, ModelId } from '../types'

interface Props {
  panels: PanelConfig[]
  onAddPanel: () => void
  onRemovePanel: (panelId: string) => void
  onChangeModel: (panelId: string, modelId: ModelId) => void
}

export default function PanelGrid({ panels, onAddPanel, onRemovePanel, onChangeModel }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {panels.map(panel => (
          <Panel
            key={panel.id}
            panel={panel}
            canRemove={panels.length > 1}
            onRemove={() => onRemovePanel(panel.id)}
            onChangeModel={(modelId) => onChangeModel(panel.id, modelId)}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={onAddPanel}
        className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
      >
        <PlusIcon className="h-4 w-4" />
        Add Panel
      </button>
    </div>
  )
}
```

**Grid note:** The fixed breakpoint grid `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` is simpler and more predictable than `repeat(auto-fill, minmax(...))` for this use case. For an N-panel comparison tool where the user controls panel count, fixed breakpoints give better readability control.

### Pattern 4: Textarea with resize-y

```tsx
// src/components/SharedInputs.tsx
interface Props {
  systemPrompt: string
  userMessage: string
  onSystemPromptChange: (v: string) => void
  onUserMessageChange: (v: string) => void
}

export default function SharedInputs({ systemPrompt, userMessage, onSystemPromptChange, onUserMessageChange }: Props) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">System Prompt</label>
        <textarea
          value={systemPrompt}
          onChange={e => onSystemPromptChange(e.target.value)}
          rows={4}
          placeholder="You are a helpful assistant..."
          className="w-full resize-y rounded-md bg-gray-900 border border-gray-700 text-gray-100
                     placeholder-gray-600 px-3 py-2 text-sm focus:outline-none
                     focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">User Message</label>
        <textarea
          value={userMessage}
          onChange={e => onUserMessageChange(e.target.value)}
          rows={3}
          placeholder="Enter your prompt..."
          className="w-full resize-y rounded-md bg-gray-900 border border-gray-700 text-gray-100
                     placeholder-gray-600 px-3 py-2 text-sm focus:outline-none
                     focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
    </div>
  )
}
```

### Pattern 5: API key fields

Each field uses `type="password"` with a show/hide toggle using `Eye`/`EyeOff` from lucide-react. The notice appears once per field, inline beneath the input, not as a shared banner.

```tsx
// src/components/ApiKeySection.tsx
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { ApiKeys, Provider } from '../types'

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
}

function ApiKeyField({ label, value, onChange }: FieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-gray-400">{label}</label>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-..."
          className="w-full rounded-md bg-gray-900 border border-gray-700 text-gray-100
                     placeholder-gray-600 px-3 py-2 pr-9 text-sm font-mono
                     focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          className="absolute inset-y-0 right-0 px-3 text-gray-500 hover:text-gray-300"
          aria-label={visible ? 'Hide key' : 'Show key'}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <p className="text-xs text-gray-500">Your key lives only in this browser session.</p>
    </div>
  )
}

interface Props {
  apiKeys: ApiKeys
  onSetKey: (provider: Provider, value: string) => void
}

export default function ApiKeySection({ apiKeys, onSetKey }: Props) {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-medium text-gray-400">API Keys</h2>
      <ApiKeyField label="Anthropic" value={apiKeys.anthropic} onChange={v => onSetKey('anthropic', v)} />
      <ApiKeyField label="OpenAI"    value={apiKeys.openai}    onChange={v => onSetKey('openai', v)} />
      <ApiKeyField label="Google"    value={apiKeys.google}    onChange={v => onSetKey('google', v)} />
    </div>
  )
}
```

### Pattern 6: Run button (non-functional, Phase 2)

Run button lives at the bottom of the shared inputs area, above the panel grid, so it's visible without scrolling past panels.

```tsx
// src/components/RunButton.tsx
interface Props {
  disabled?: boolean
}

export default function RunButton({ disabled = false }: Props) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white
                 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed
                 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                 focus:ring-offset-gray-950 transition-colors"
    >
      Run
    </button>
  )
}
```

Phase 2: `<RunButton disabled />` — always disabled. Phase 3 wires the actual handler.

### Pattern 7: App.tsx composition

```tsx
// src/App.tsx (Phase 2)
import { useLabState } from './hooks/useLabState'
import { MODEL_CONFIGS } from './constants/models'
import type { ModelId } from './types'
import SharedInputs from './components/SharedInputs'
import PanelGrid from './components/PanelGrid'
import ApiKeySection from './components/ApiKeySection'
import RunButton from './components/RunButton'

function App() {
  const [state, dispatch] = useLabState()

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-white">PromptLab</h1>
      </header>
      <div className="flex h-[calc(100vh-57px)]">
        <main className="flex-1 overflow-y-auto p-6 space-y-4">
          <SharedInputs
            systemPrompt={state.systemPrompt}
            userMessage={state.userMessage}
            onSystemPromptChange={v => dispatch({ type: 'SET_SYSTEM_PROMPT', value: v })}
            onUserMessageChange={v => dispatch({ type: 'SET_USER_MESSAGE', value: v })}
          />
          <RunButton disabled />
          <PanelGrid
            panels={state.panels}
            onAddPanel={() => dispatch({ type: 'ADD_PANEL' })}
            onRemovePanel={id => dispatch({ type: 'REMOVE_PANEL', panelId: id })}
            onChangeModel={(id, modelId) => dispatch({ type: 'SET_PANEL_MODEL', panelId: id, modelId })}
          />
        </main>
        <aside className="w-80 border-l border-gray-800 bg-gray-900/50 overflow-y-auto p-4">
          <ApiKeySection
            apiKeys={state.apiKeys}
            onSetKey={(provider, value) => dispatch({ type: 'SET_API_KEY', provider, value })}
          />
          <div className="mt-6">
            <h2 className="text-sm font-medium text-gray-400 mb-4">History</h2>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default App
```

### Anti-Patterns to Avoid

- **Generating `crypto.randomUUID()` inside the render function or JSX:** Keys must be generated when state transitions create new panels (inside the reducer/factory), not during render. Calling `crypto.randomUUID()` in JSX means every render gives every panel a new key, destroying component state.
- **Storing API keys in `useState` directly in App.tsx:** Keeps them outside the reducer, making Phase 3 harder. Put them in the reducer from the start.
- **Using `type="text"` for API key fields by default:** Start as `type="password"` and let the user opt into visibility. Text by default risks accidental screen sharing exposure.
- **Using a single shared "session notice" banner for all API keys:** Per-field notices are clearer and users can't miss which field they're entering a key for.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Icon components | Custom SVG wrappers | `lucide-react` (already installed) | Eye, EyeOff, Plus, X are all in 0.511.0 |
| Class merging | String concatenation | `clsx` + `tailwind-merge` (already installed) | Handles Tailwind class conflicts correctly |
| UUID generation | Custom ID function | `crypto.randomUUID()` (Web API, no import needed) | Available in all modern browsers; no package needed |
| Auto-growing textarea | JS resize observer | `field-sizing-content` Tailwind utility | Added in Tailwind v4.3; but the requirement says "resizable textarea" not "auto-growing" — `resize-y` is correct here |

---

## Common Pitfalls

### Pitfall 1: `providerMap` defined in two places

The `providerMap` (ModelId → Provider) will be written once in `makePanel` and again in the `SET_PANEL_MODEL` case unless it is extracted to `MODEL_CONFIGS`. The plan must make sure the reducer derives provider from `MODEL_CONFIGS`, not from an inline map.

**How to avoid:** Define `MODEL_CONFIGS` first in `src/constants/models.ts`. Have `makePanel` and the reducer both call `MODEL_CONFIGS[modelId].provider`.

### Pitfall 2: Key instability on panel add/remove

If `makePanel()` is called during JSX render (e.g., `panels.map(() => makePanel())`), every render produces new IDs, causing React to unmount/remount every panel. This destroys `<select>` focus state and flickers.

**How to avoid:** `makePanel()` is called only inside reducer actions (`ADD_PANEL`, initial state). Panel IDs are stable for their lifetime.

### Pitfall 3: `@tailwindcss/forms` sets `resize: none` on textareas

The `@tailwindcss/forms` plugin's base reset does set `resize: none` on `<textarea>` elements as part of its cross-browser normalization. In Tailwind v4, utilities are output after the plugin's component layer, so `resize-y` **will** override it correctly. This is the expected behavior per the plugin's design philosophy ("easy to override with utilities").

**Verification:** The current project CSS (index.css) uses `@plugin "@tailwindcss/forms"` before `@layer base`, which is correct. Adding `resize-y` to the textarea className is sufficient.

**Warning sign:** If resize handles don't appear, check browser devtools to confirm `resize: vertical` is applied and not overridden by a higher-specificity rule.

### Pitfall 4: `autoComplete="off"` is needed on API key inputs

Without it, browsers auto-fill saved passwords into the API key fields. Use `autoComplete="off"` and `spellCheck={false}`. Some browsers ignore `autoComplete="off"` for password fields — this is acceptable; the alternative is worse.

### Pitfall 5: `type="password"` prevents browser DevTools peeking but not memory

The requirement states keys must not go to localStorage, sessionStorage, or the network. React state satisfies this. No extra measures are needed. Do not add any form of encryption or hashing of keys in state — that adds false complexity.

### Pitfall 6: Minimum 1 panel enforcement in reducer, not in UI

The "at least 1 panel remains" rule should be enforced in the reducer (return state unchanged if `panels.length <= 1`), not only by hiding/disabling the remove button. Belt-and-suspenders: both UI and reducer enforce it.

---

## Research Question Answers

### Q1: State architecture

Use `useReducer` in a dedicated `src/hooks/useLabState.ts` hook. The state shape for Phase 2 is:

```typescript
interface LabState {
  systemPrompt: string
  userMessage: string
  panels: PanelConfig[]
  apiKeys: ApiKeys
}
```

Phase 3 adds `isRunning: boolean` and `runs: Run[]` to this same interface without restructuring. The hook lives outside App.tsx so it can be tested independently and later wrapped with `useTransition` for the async run flow.

**useState vs useReducer:** With 4 related state fields and panel add/remove mutations, `useReducer` is the correct choice. The dispatch function reference is stable across renders, making it safe to pass to child components without `useCallback`.

### Q2: MODEL_CONFIGS constant

See Pattern 2 above. The exact mapping:

```
'claude-sonnet-4-5' → anthropic,  "Claude Sonnet 4.5"
'claude-haiku-4-5'  → anthropic,  "Claude Haiku 4.5"
'gpt-4o'            → openai,     "GPT-4o"
'gpt-4o-mini'       → openai,     "GPT-4o mini"
'gemini-1.5-pro'    → google,     "Gemini 1.5 Pro"
'gemini-1.5-flash'  → google,     "Gemini 1.5 Flash"
```

### Q3: Panel add/remove mechanics

See Pattern 3 (PanelGrid) above. Grid class: `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`. Remove button is hidden (`hidden`) when `panels.length === 1`, disabled in reducer regardless. Add button is a plain `<button>` with `+ Add Panel` text below the grid.

### Q4: Resizable textarea with @tailwindcss/forms

`resize-y` on the textarea className works correctly with Tailwind v4 + @tailwindcss/forms 0.5.x. The forms plugin resets textarea to `resize: none` but Tailwind v4 utilities output in a later layer and override it. No workaround needed. The alternative `field-sizing-content` (auto-grow without JS) is available in Tailwind v4.1+ but the requirement specifies a user-draggable resizable textarea, so `resize-y` is the correct choice.

### Q5: API key field implementation

- One notice per field, inline beneath the input (not a shared banner).
- Default `type="password"` with a show/hide toggle using `Eye`/`EyeOff` icons from lucide-react.
- `autoComplete="off"`, `spellCheck={false}`.
- Notice text: "Your key lives only in this browser session."
- See Pattern 5 (ApiKeySection) above.

### Q6: Run button placement

Between SharedInputs and PanelGrid in the main scroll area. This placement ensures it's visible without scrolling past panels on initial load. Phase 2: always renders `<RunButton disabled />`. Phase 3 adds the run handler and controls the `disabled` prop.

### Q7: Component decomposition

The proposed decomposition is correct:

- `SharedInputs` — system prompt + user message textareas, receives string values + change handlers
- `PanelGrid` — grid layout + Add Panel button, receives panels array + handlers
- `Panel` — single panel card with model `<select>` + remove button
- `ApiKeySection` — 3 key fields, lives in the aside sidebar
- `RunButton` — single button, disabled in Phase 2

This decomposition creates clean props-drilling for Phase 3: Phase 3 adds `onRun` to the button handler and adds `status`/`result` props to `Panel`. No structural re-work.

### Q8: Canonical model IDs (CRITICAL — see note below)

**IMPORTANT FINDING:** The existing `ModelId` type in `src/types/index.ts` uses IDs that are now partially outdated or are legacy aliases. Based on live Anthropic documentation (verified 2026-05-13):

| ModelId in types | Current API alias | Dated API ID | Status |
|-----------------|-------------------|--------------|--------|
| `claude-sonnet-4-5` | `claude-sonnet-4-5` | `claude-sonnet-4-5-20250929` | **LEGACY** — still works as alias |
| `claude-haiku-4-5` | `claude-haiku-4-5` | `claude-haiku-4-5-20251001` | **Active GA** — alias works |
| `gpt-4o` | `gpt-4o` | `gpt-4o-2024-11-20` | **Active GA** |
| `gpt-4o-mini` | `gpt-4o-mini` | `gpt-4o-mini-2024-07-18` | **Active GA** |
| `gemini-1.5-pro` | — | — | **DEPRECATED** — returns 404 |
| `gemini-1.5-flash` | — | — | **DEPRECATED** — returns 404 |

**Claude Sonnet 4.5** is now a "legacy" model (still available but superseded by Claude Sonnet 4.6). The alias `claude-sonnet-4-5` still resolves.

**Gemini 1.5 Pro and 1.5 Flash are shut down** as of early 2026 — all requests return 404. Google's current lineup is Gemini 2.5 (Flash, Pro) and Gemini 3.x.

**Decision required:** The `ModelId` type uses `'gemini-1.5-pro'` and `'gemini-1.5-flash'` which will fail at runtime in Phase 3. The plan must address this. Options:
1. Change ModelIds to current Gemini 2.5 models now (requires updating `src/types/index.ts`)
2. Keep existing IDs as a known-broken placeholder and note that Phase 3 will fix them

The plan should update the Gemini model IDs in `src/types/index.ts` to `'gemini-2.5-pro'` and `'gemini-2.5-flash'` when building Phase 2, since the types must match actual API identifiers before Phase 3 wires the calls.

### Q9: Provider derivation

Use `MODEL_CONFIGS[modelId].provider`. Export a `getProvider(modelId: ModelId): Provider` helper from `src/constants/models.ts`. The reducer also uses this directly. Do not embed provider derivation as inline ternaries or switch statements scattered across components.

### Q10: Panel ID generation

`crypto.randomUUID()` is available natively in all modern browsers (Chrome 92+, Firefox 95+, Safari 15.4+). No import required. Generate IDs inside `makePanel()` which is called only from reducer action handlers, not during render. This guarantees stable React keys.

---

## Open Questions

1. **Gemini model IDs (HIGH PRIORITY — OPEN)**
   - What we know: `gemini-1.5-pro` and `gemini-1.5-flash` are shut down as of 2026. Google's current API provides `gemini-2.5-pro` and `gemini-2.5-flash`.
   - What's unclear: Whether the project owner wants to keep the existing ModelId type frozen for Phase 2 and fix it in Phase 3, or update it now.
   - Recommendation: Update `ModelId` type and `MODEL_CONFIGS` in Phase 2 to use `gemini-2.5-pro` and `gemini-2.5-flash`. The type change is a one-line fix and prevents runtime 404s in Phase 3.

2. **Claude Sonnet 4.5 currency (LOW PRIORITY — OPEN)**
   - What we know: `claude-sonnet-4-5` is a legacy model alias (still works). Current frontier is `claude-sonnet-4-6`.
   - What's unclear: Whether the project owner wants to update to current models (Sonnet 4.6, Haiku 4.5) or keep the existing 6-model set as-is for now.
   - Recommendation: Keep existing Claude model IDs for Phase 2 since they still resolve. Address in a future phase or scope discussion.

---

## State of the Art

| Old Approach | Current Approach | Changed | Impact |
|--------------|-----------------|---------|--------|
| `tailwind.config.js` plugins array | `@plugin "@tailwindcss/forms"` in CSS | Tailwind v4 | Already correct in index.css |
| `tailwind.config.js` dark mode | `@custom-variant dark` in CSS | Tailwind v4 | Already correct in index.css |
| `uuid` npm package for IDs | `crypto.randomUUID()` (Web API) | Baseline modern browser | No package needed |
| JS-driven textarea auto-grow | `field-sizing-content` utility | Tailwind v4 | Available but not needed for this req |
| Fixed 2-panel layout | `panels: PanelConfig[]` + add/remove | Phase 2 introduces this | Reducer handles cleanly |

**Deprecated/outdated:**
- `gemini-1.5-pro`, `gemini-1.5-flash`: Shut down. Returns 404. Must be replaced with Gemini 2.5 models.
- `claude-sonnet-4-5`: Legacy alias, still works. Not urgent.

---

## Sources

### Primary (HIGH confidence)
- Anthropic Models Overview (live, fetched 2026-05-13): https://platform.claude.com/docs/en/about-claude/models/overview
- OpenAI GPT-4o Model Docs (live, fetched 2026-05-13): https://developers.openai.com/api/docs/models/gpt-4o
- OpenAI GPT-4o-mini Model Docs (live, fetched 2026-05-13): https://developers.openai.com/api/docs/models/gpt-4o-mini
- Google Gemini API Models (live, fetched 2026-05-13): https://ai.google.dev/gemini-api/docs/models
- React useReducer docs: https://react.dev/reference/react/useReducer
- Tailwind resize docs: https://tailwindcss.com/docs/resize
- Tailwind field-sizing docs: https://tailwindcss.com/docs/field-sizing

### Secondary (MEDIUM confidence)
- @tailwindcss/forms GitHub (README): https://github.com/tailwindlabs/tailwindcss-forms
- Tailwind v4 forms ordering issue (closed): https://github.com/tailwindlabs/tailwindcss/issues/16254

### Tertiary (LOW confidence)
- WebSearch results on Gemini 1.5 deprecation — corroborated by live Google docs
- Community patterns for useReducer custom hook composition

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed, versions confirmed
- Architecture: HIGH — patterns verified against React and Tailwind official docs
- Model IDs (Claude, OpenAI): HIGH — verified against live API docs
- Model IDs (Gemini 1.5): HIGH (confirmed deprecated/404) — live Google docs
- Pitfalls: HIGH — sourced from official docs and GitHub issues
- Resize-y + forms plugin: MEDIUM — behavior confirmed by design intent; no explicit "does not interfere" statement found in official docs, but the plugin's stated purpose is "easy to override with utilities"

**Research date:** 2026-05-13
**Valid until:** 2026-06-13 (stable stack; Gemini model IDs should be reverified if >30 days pass)
