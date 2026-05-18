# Phase 6: Polish + Table Stakes - Research

**Researched:** 2026-05-18
**Domain:** React state management, provider SDK temperature params, keyboard events
**Confidence:** HIGH (all findings verified against installed node_modules type definitions)

---

## Summary

Phase 6 adds three orthogonal features: temperature state + API wiring, Cmd/Ctrl+Enter keyboard
shortcut, and a Clear button. All three are low-risk additions to the existing reducer/dispatch
pattern. The temperature work touches the most files (LabState, callProvider signature, App.tsx,
SharedInputs), but no file needs a structural rewrite.

The keyboard shortcut is best implemented as a document-level `useEffect` in App.tsx — not on
individual elements — so it fires regardless of focus. The Clear button needs only one new
reducer action that hard-resets three fields while leaving panels and apiKeys untouched.

All three features can ship in one plan with careful task ordering: temperature state first (pure
data plumbing), then keyboard shortcut (reads state without touching it), then Clear (single
reducer case + button). No wave-split needed.

**Primary recommendation:** Temperature → LabState as `SET_TEMPERATURE` action with default 0.7.
Add `temperature` param to `callProvider` and each private call function. Wire keyboard shortcut
to document in `useEffect` in App.tsx. Add `CLEAR_INPUTS` reducer action.

---

## Standard Stack

No new libraries required. Everything below is already installed.

### Core (already in project)
| Library | Installed Version | Use in Phase 6 |
|---------|-------------------|----------------|
| `@anthropic-ai/sdk` | 0.41.0 | `temperature` field in `client.messages.create()` |
| `openai` | 5.3.0 | `temperature` field in `client.chat.completions.create()` |
| `@google/genai` | 2.1.0 | `temperature` in `config` object of `ai.models.generateContent()` |
| React (useEffect, useReducer) | 19.1.0 | keyboard shortcut hook, reducer action |
| Tailwind CSS | 4.1.5 | slider styling (manual, see pitfall below) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `input[type=range]` (native) | react-range, react-slider | No added value for a single slider; native range is sufficient and requires zero deps |
| document-level keydown | `onKeyDown` on each textarea | Document-level fires regardless of focus; per-element requires focus management |
| single `CLEAR_INPUTS` action | dispatching SET_SYSTEM_PROMPT + SET_USER_MESSAGE + SET_TEMPERATURE separately | Single action is atomic; three dispatches cause three re-renders unnecessarily |

**Installation:** None required.

---

## Architecture Patterns

### Temperature State

Temperature belongs in `LabState`, not in local component state. Reasons:

1. App.tsx already needs to read it at run-time to pass to `callProvider`.
2. Clear must reset it — Clear is a reducer action that resets LabState fields; local state in
   SharedInputs would be invisible to the reducer.
3. Consistent with established pattern: all shared concerns go through the reducer.

Default value: **0.7** (industry convention; sits between deterministic 0 and creative 1; matches
what most playgrounds show as default; Anthropic docs say default is 1.0 but no model benefits
from starting users at max randomness).

```typescript
// In useLabState.ts — LabState addition
export interface LabState {
  // ... existing fields ...
  temperature: number  // add this
}

// New action type
| { type: 'SET_TEMPERATURE'; value: number }
| { type: 'CLEAR_INPUTS' }

// initialState addition
const initialState: LabState = {
  // ... existing ...
  temperature: 0.7,
}

// Reducer cases
case 'SET_TEMPERATURE':
  return { ...state, temperature: action.value }

case 'CLEAR_INPUTS':
  return {
    ...state,
    systemPrompt: '',
    userMessage: '',
    temperature: 0.7,
    // panels, apiKeys, isRunning, panelResults, runs — all preserved
  }
```

### callProvider Signature Change

Add `temperature: number` as the fifth positional parameter. This is the minimal change — no
config object needed at this scale. All three private functions (`callAnthropic`, `callOpenAI`,
`callGoogle`) need the same addition.

```typescript
// src/lib/api.ts

export async function callProvider(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKeys: ApiKeys,
  temperature: number,        // new
): Promise<PanelResult>

// Anthropic — add to messages.create():
const msg = await client.messages.create({
  model: panel.modelId,
  max_tokens: MAX_TOKENS,
  temperature,                // add
  system: systemPrompt || undefined,
  messages: [{ role: 'user', content: userMessage }],
})

// OpenAI — add to chat.completions.create():
const completion = await client.chat.completions.create({
  model: panel.modelId,
  max_tokens: MAX_TOKENS,
  temperature,                // add
  messages: [...],
})

// Google — add to config object:
const response = await ai.models.generateContent({
  model: panel.modelId,
  contents: userMessage,
  config: {
    ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
    maxOutputTokens: MAX_TOKENS,
    temperature,              // add here, inside config
  },
})
```

### App.tsx — threading temperature through handleRun

```typescript
async function handleRun() {
  if (!canRun || state.isRunning) return
  const systemPrompt = state.systemPrompt
  const userMessage = state.userMessage
  const temperature = state.temperature        // snapshot
  const apiKeys = state.apiKeys
  const panelsSnapshot = state.panels
  dispatch({ type: 'RUN_START' })
  const results = await Promise.all(
    panelsSnapshot.map(panel =>
      callProvider(panel, systemPrompt, userMessage, apiKeys, temperature)  // pass it
    )
  )
  const run: Run = {
    id: crypto.randomUUID(),
    systemPrompt,
    userMessage,
    temperature,                               // record it
    timestamp: Date.now(),
    panels: results,
    notes: '',
  }
  dispatch({ type: 'RUN_COMPLETE', run })
}
```

### Keyboard Shortcut Pattern

Use `useEffect` in App.tsx with a document-level `keydown` listener. Return a cleanup function.

```typescript
// In App.tsx, inside the App component
useEffect(() => {
  function onKeyDown(e: KeyboardEvent) {
    // Mac: metaKey (Cmd), Windows/Linux: ctrlKey
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()        // prevent form submission or browser default
      handleRun()               // same guard inside handleRun() handles disabled state
    }
  }
  document.addEventListener('keydown', onKeyDown)
  return () => document.removeEventListener('keydown', onKeyDown)
}, [handleRun])   // handleRun must be stable — wrap in useCallback
```

**handleRun must be useCallback** to avoid the listener being re-attached on every render:

```typescript
const handleRun = useCallback(async () => {
  if (!canRun || state.isRunning) return
  // ... existing body ...
}, [canRun, state.isRunning, state.systemPrompt, state.userMessage,
    state.temperature, state.apiKeys, state.panels, dispatch])
```

### Temperature Slider in SharedInputs

The slider is a controlled `input[type=range]`. SharedInputs receives `temperature` and
`onTemperatureChange` as new props. Display current value as text alongside the slider.

```typescript
// Props addition
interface Props {
  systemPrompt: string
  userMessage: string
  temperature: number                          // new
  onSystemPromptChange: (v: string) => void
  onUserMessageChange: (v: string) => void
  onTemperatureChange: (v: number) => void     // new
  onRun: () => void                            // for keyboard shortcut delegation (optional — see note)
}

// JSX
<div className="flex items-center gap-3">
  <label className="text-xs font-medium text-gray-400 shrink-0">Temperature</label>
  <input
    type="range"
    min={0}
    max={1}
    step={0.1}
    value={temperature}
    onChange={e => onTemperatureChange(parseFloat(e.target.value))}
    className="flex-1 accent-blue-500"
  />
  <span className="text-xs text-gray-400 w-6 text-right">{temperature.toFixed(1)}</span>
</div>
```

### Clear Button Placement

The spec says "reset all input fields." Based on current layout:
- SharedInputs area (system prompt, user message, temperature) is in `<main>`
- Run button is directly below SharedInputs

Recommended: place Clear button adjacent to Run button, as a secondary action.
No confirmation dialog required — the spec says "no page reload," implying immediate action.
Clear does NOT wipe panel configuration, history, or API keys.

```typescript
// In App.tsx, below RunButton
<div className="flex gap-2">
  <RunButton onClick={handleRun} disabled={state.isRunning || !canRun} />
  <button
    type="button"
    onClick={() => dispatch({ type: 'CLEAR_INPUTS' })}
    className="rounded-md border border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-300
               hover:border-gray-600 hover:text-white disabled:opacity-40 transition-colors"
  >
    Clear
  </button>
</div>
```

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Multi-key detection | Custom key-combo state machine | `e.metaKey || e.ctrlKey` + `e.key === 'Enter'` | Browser KeyboardEvent already normalizes this |
| Slider component | Custom drag-based slider | `input[type=range]` native | Zero deps, accessible, works everywhere |
| Cross-platform modifier key | Manual OS detection | `e.metaKey` (Mac Cmd) + `e.ctrlKey` (Win/Linux Ctrl) checked together | Both evaluate to false on the other platform |

---

## Common Pitfalls

### Pitfall 1: Stale closure in keyboard listener
**What goes wrong:** The `useEffect` captures an old `handleRun` that closes over stale state
(e.g., the `isRunning` flag from initial render). Cmd+Enter appears to do nothing.
**Why it happens:** `useEffect` dependency array is missing `handleRun`, or `handleRun` itself is
not memoized with `useCallback`.
**How to avoid:** Wrap `handleRun` in `useCallback` with its full dependency array. Add
`handleRun` to the `useEffect` dep array. Re-verify by changing state after mount and testing
the shortcut.
**Warning signs:** Shortcut fires API call even when `canRun` is false.

### Pitfall 2: @tailwindcss/forms does NOT style input[type=range]
**What goes wrong:** The slider renders as the browser default — grey, unskinned, inconsistent
across OS X/Windows. Looks out of place in the dark theme.
**Why it happens:** `@tailwindcss/forms` explicitly omits `[type='range']` from its reset rules
(verified in `node_modules/@tailwindcss/forms/src/index.js`).
**How to avoid:** Use Tailwind's `accent-{color}` utility (`accent-blue-500`) which controls the
thumb and track tint on modern browsers without custom CSS. That's sufficient for a minimal dark
UI. Do not add custom `::-webkit-slider-thumb` rules unless designs require pixel-perfect custom
styling.
**Warning signs:** Slider thumb is grey/white on dark background.

### Pitfall 3: Temperature ranges differ between providers
**What goes wrong:** Setting a value above 1.0 works for OpenAI (range 0–2) but stays within
bounds for Anthropic (range 0–1) and Google (range 0–2 for Gemini but spec constraint is 0–1).
**How to avoid:** The slider is capped at 1.0 (the spec requirement) which keeps all three
providers safe. Do not expand the slider beyond 1.0 without auditing each provider's valid range.

| Provider | Valid Range | Param Location | Type |
|----------|-------------|----------------|------|
| Anthropic | 0.0–1.0 | `messages.create({ temperature })` | `number` (optional) |
| OpenAI | 0–2 | `chat.completions.create({ temperature })` | `number \| null` (optional) |
| Google | 0.0–2.0 (Gemini) | `generateContent({ config: { temperature } })` | `number` (optional) |

All three use the same parameter name: `temperature`. Anthropic's type definition is verified as
`temperature?: number` in `messages/messages.ts` (range 0.0–1.0 per JSDoc). OpenAI is
`temperature?: number | null` (range 0–2). Google is `temperature?: number` inside
`GenerateContentConfig` (range 0.0–2.0 per JSDoc in `web.d.ts` line 4834, comment says
"(0.0, 2.0]").

### Pitfall 4: Forgetting to snapshot temperature before RUN_START dispatch
**What goes wrong:** `RUN_START` clears `panelResults` but does not mutate temperature. However,
the pattern is snapshot-before-dispatch for all inputs. If temperature were read AFTER dispatch,
it would still be current (since RUN_START doesn't change it), but consistency with the
established snapshot pattern is important for the immutable history record.
**How to avoid:** Snapshot `temperature` alongside `systemPrompt` and `userMessage` before
`dispatch({ type: 'RUN_START' })`. Already shown in the handleRun pattern above.

### Pitfall 5: parseFloat on range onChange value
**What goes wrong:** `e.target.value` from an input is always a string even for `type="range"`.
Passing the raw string to `onTemperatureChange` would produce NaN behavior in the reducer and
API call.
**How to avoid:** Always `parseFloat(e.target.value)` before dispatching. The step={0.1}
constraint means the string will be a valid float representation ("0.1", "0.5", "1.0").

---

## Code Examples

### Anthropic temperature field (verified from node_modules)
```typescript
// @anthropic-ai/sdk 0.41.0 — src/resources/messages/messages.ts
// MessageCreateParamsBase interface:
// "Defaults to `1.0`. Ranges from `0.0` to `1.0`."
temperature?: number;

// Usage:
await client.messages.create({
  model: panel.modelId,
  max_tokens: MAX_TOKENS,
  temperature: 0.7,
  system: systemPrompt || undefined,
  messages: [{ role: 'user', content: userMessage }],
})
```

### OpenAI temperature field (verified from node_modules)
```typescript
// openai 5.3.0 — src/resources/chat/completions/completions.ts
// "between 0 and 2"
temperature?: number | null;

// Usage:
await client.chat.completions.create({
  model: panel.modelId,
  max_tokens: MAX_TOKENS,
  temperature: 0.7,
  messages: [...],
})
```

### Google temperature field (verified from node_modules)
```typescript
// @google/genai 2.1.0 — dist/web/web.d.ts, GenerateContentConfig interface
// "The valid range is (0.0, 2.0]"
temperature?: number;

// Usage: temperature goes inside config, not at top level
await ai.models.generateContent({
  model: panel.modelId,
  contents: userMessage,
  config: {
    ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
    maxOutputTokens: MAX_TOKENS,
    temperature: 0.7,
  },
})
```

### Document-level keyboard listener with cleanup
```typescript
// useEffect cleanup pattern — standard React
useEffect(() => {
  const handler = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleRun()
    }
  }
  document.addEventListener('keydown', handler)
  return () => document.removeEventListener('keydown', handler)
}, [handleRun])
```

---

## State of the Art

| Old Approach (this codebase) | Phase 6 Approach | Impact |
|------------------------------|------------------|--------|
| `temperature: 0` hardcoded in Run record | `temperature: state.temperature` from reducer | History accurately records the temperature used |
| No temperature param in `callProvider` | `temperature: number` as 5th param | All three providers receive the user-selected value |
| No keyboard shortcut | `useEffect` document keydown, Cmd/Ctrl+Enter | Standard playground UX expectation met |
| No Clear button | `CLEAR_INPUTS` reducer action + button | Fast iteration without page reload |

---

## Wave Structure Decision

**Single plan is correct.** The three features have a clear dependency chain within one plan:

1. **Temperature state plumbing** (LabState + reducer + callProvider signature + App.tsx)
   — Pure data, no UI changes except wiring SharedInputs props.
2. **SharedInputs temperature slider** — UI only, reads new props from step 1.
3. **Keyboard shortcut** — Reads `handleRun` and state; depends on `handleRun` being a stable
   `useCallback` (which is established in step 1 when wrapping it).
4. **Clear button** — Depends on `CLEAR_INPUTS` reducer case (step 1) and a button in App.tsx.

No circular dependencies. Each task's output is the next task's input. Complexity is bounded:
~50 lines added to useLabState.ts, ~15 lines to api.ts, ~20 lines to App.tsx, ~15 lines to
SharedInputs.tsx. Total surface is well within a single focused plan.

---

## Open Questions

1. **handleRun as useCallback vs inline function**
   - What we know: Current App.tsx uses an `async function handleRun()` declaration (not
     useCallback). The keyboard `useEffect` requires a stable ref to avoid re-adding the listener
     on every render.
   - What's unclear: Whether to refactor `handleRun` to `useCallback` or use a `useRef` pattern
     to hold the latest version.
   - Recommendation: Convert to `useCallback`. The dep array is explicit and the linter enforces
     it. The `useRef` workaround is a valid but obscure alternative that creates extra cognitive
     load for this codebase.

2. **Clear button position relative to RunButton**
   - What we know: RunButton renders as `w-full` (full-width block). Placing Clear adjacent
     requires either making both buttons in a flex row (changing RunButton's width) or placing
     Clear separately below/above.
   - What's unclear: Whether the design should keep Run full-width and put Clear as a smaller
     secondary button to its right, or whether both share equal width.
   - Recommendation: Wrap both in `<div className="flex gap-2">`. Give RunButton `flex-1` to
     take remaining space, Clear a fixed `px-4` width. The Clear button is secondary — smaller
     is intentional.

---

## Sources

### Primary (HIGH confidence — verified against installed node_modules)
- `node_modules/@anthropic-ai/sdk/src/resources/messages/messages.ts` — temperature field
  declaration and range (0.0–1.0, default 1.0)
- `node_modules/openai/src/resources/chat/completions/completions.ts` — temperature field (0–2,
  `number | null`)
- `node_modules/@google/genai/dist/web/web.d.ts` line 4198 — `GenerateContentConfig` interface
  with `temperature?: number`, line 4834 JSDoc states "(0.0, 2.0]"
- `node_modules/@tailwindcss/forms/src/index.js` — confirmed `[type='range']` is NOT in the
  plugin's selector list
- `src/hooks/useLabState.ts` — full reducer source, `LabState` interface, `initialState`
- `src/lib/api.ts` — current `callProvider` signature and all three private call functions
- `src/App.tsx` — current `handleRun` implementation and component structure
- `src/components/SharedInputs.tsx` — current props interface (no temperature yet)

### Secondary (MEDIUM confidence)
- React useEffect keyboard listener pattern: standard approach documented across multiple
  sources, consistent with React 19 behavior; no library-specific verification needed as this
  is core React

### Tertiary (LOW confidence — not needed; all questions answered from source)
- None

---

## Metadata

**Confidence breakdown:**
- Temperature API (all three providers): HIGH — read directly from installed type definitions
- React keyboard shortcut pattern: HIGH — standard React useEffect/cleanup, well-established
- Clear semantics and reducer design: HIGH — direct consequence of existing reducer pattern
- Slider styling (accent-blue-500 sufficient): MEDIUM — verified @tailwindcss/forms omits range,
  but cross-browser `accent-color` rendering varies; works in all modern browsers (Chrome, Safari,
  Firefox, Edge) per MDN, but exact appearance differs
- Wave structure (single plan): HIGH — dependency chain is clear and total code delta is small

**Research date:** 2026-05-18
**Valid until:** 2026-06-18 (stable ecosystem; SDK major versions unlikely to change in 30 days)
