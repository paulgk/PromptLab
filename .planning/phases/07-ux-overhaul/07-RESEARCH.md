# Phase 7: UX Overhaul — Research

**Researched:** 2026-05-18
**Domain:** React 19 + Tailwind CSS v4 component UX patterns
**Confidence:** HIGH (codebase read directly; library APIs verified via installed packages and official docs)

---

## Executive Summary

- **Biggest risk — SC4 bottom drawer vs. page scroll (SC3):** The current layout uses `h-[calc(100vh-57px)]` with `overflow-y-auto` on `<main>`. SC3 requires killing that cap so the page scrolls naturally. SC4 requires a collapsible drawer. These two interact: once `<main>` is no longer a fixed-height scroll container, the drawer must be `fixed` positioned (not `sticky`). The layout restructure underpins five other success criteria.

- **Biggest risk — SC7 diff mode:** The `diff` library (`diffWords`) is the right tool (~10 KB gzipped), but the semantic question "text present in one panel but not others" maps to a **word-set exclusion** algorithm, not a two-string diff. With N panels you compute, for each panel, the words that don't appear in ANY other panel's response, then highlight those in-place. This is straightforward to hand-roll using `diffWords` as the tokeniser; no full diff-viewer component is needed.

- **Biggest risk — SC9 focused panel:** Implementing a full-screen overlay for a single panel requires careful Escape-key coordination. `App.tsx` already listens for `Cmd+Enter` on `document`. A panel focus overlay must intercept `Escape` at the document level too, but must NOT block `Cmd+Enter`. Priority: mount the overlay's keydown listener *after* the global one, and check `e.key === 'Escape'` only (no conflict with Cmd+Enter).

- **Key decision — SC2 API key popover:** Native HTML `popover` attribute is Baseline since April 2025 (Chrome 114+, Firefox 125+, Safari 17+). For this internal tool, native popover is appropriate: zero JS positioning logic, light-dismiss built in, and Tailwind v4's `open:` + `starting:` variants handle animations. No FloatingUI or Radix dependency needed.

- **Key decision — new packages:** Add only `diff` (~10 KB gzipped) for SC7. All other 10 success criteria are achievable with existing dependencies (React, Tailwind v4, lucide-react).

---

## Standard Stack (additions)

| Library | Version | Purpose | Justification |
|---------|---------|---------|---------------|
| `diff` | ^9.0.0 | Word-level tokenised diff for SC7 | Ships `diffWords`; ~10 KB gz; tree-shakeable; already in npm ecosystem at 8M+ weekly downloads |

All other SC use existing stack: React 19 `useState`/`useEffect`/`useCallback`, Tailwind v4 utilities, lucide-react icons.

**Installation:**
```bash
npm install diff
npm install --save-dev @types/diff
```

---

## Per-Criterion Analysis

### SC1 — System prompt collapsed by default, one-click expand, session-persist

**Component targets:**
- `SharedInputs.tsx` — add collapse toggle UI and conditional rendering
- No new files

**State approach:**
- `useState<boolean>` local to `SharedInputs` — this is purely display state with no cross-boundary consumers. The reducer does not need to know about it.
- Session persistence: `sessionStorage` via `useEffect` — read initial value on mount, write on toggle. Stays local.

**Tailwind pattern:**
```tsx
// Controlled collapse: conditionally render or use max-height transition
// Option A (simpler): conditional render
{!collapsed && <textarea ... />}

// Option B (animated): max-height transition
<div className={`overflow-hidden transition-[max-height] duration-200 ${collapsed ? 'max-h-0' : 'max-h-96'}`}>
  <textarea ... />
</div>
```
Option A (conditional render) is simpler and avoids the jank of max-height transitions on unknown content height. Prefer it unless animation is explicitly required.

Header pattern:
```tsx
<button
  type="button"
  onClick={() => setCollapsed(c => !c)}
  className="flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-white"
  aria-expanded={!collapsed}
>
  <ChevronRight className={`h-3 w-3 transition-transform ${collapsed ? '' : 'rotate-90'}`} />
  System Prompt
</button>
```

**Pitfalls:**
- `sessionStorage` key collision if multiple tabs are open (acceptable for this tool)
- Forgetting `aria-expanded` on the toggle button
- If using max-height animation: must set an explicit `max-h-*` value large enough for the content — use `max-h-48` (textarea with `rows={4}`) or `max-h-[12rem]`

---

### SC2 — API keys in header popover (🔑 icon)

**Component targets:**
- `App.tsx` — add `<button popovertarget="api-keys-popover">` to `<header>`
- `ApiKeySection.tsx` — wrap in `<div popover id="api-keys-popover">` or extract to `ApiKeyPopover.tsx`
- Remove `ApiKeySection` from the `<aside>` in `App.tsx`
- New file: `components/ApiKeyPopover.tsx` (recommended for clarity)

**State approach:**
- No new state. `apiKeys` already lives in the reducer. The popover wrapper is purely layout.
- Native `popover` attribute: browser manages open/close state. No React `useState` for visibility.

**Tailwind v4 pattern (native popover):**
```tsx
// In header:
<button
  type="button"
  popovertarget="api-keys-popover"
  className="p-2 text-gray-400 hover:text-white"
  aria-label="API Keys"
>
  <KeyRound className="h-4 w-4" />
</button>

// Popover panel (positioned top-right):
<div
  id="api-keys-popover"
  popover="auto"
  className={[
    // Base: invisible while not open
    'opacity-0 transition-[opacity,display] duration-150',
    'starting:open:opacity-0 open:opacity-100',
    // Positioning: fixed top-right under header
    'fixed top-14 right-4 z-50',
    // Appearance
    'w-80 rounded-lg border border-gray-700 bg-gray-900 p-4 shadow-xl',
  ].join(' ')}
>
  <ApiKeySection apiKeys={...} onSetKey={...} />
</div>
```

**Popover type notes:**
- `popover="auto"`: light-dismiss (click outside closes), only one auto-popover open at a time
- `popover="manual"`: requires explicit close button — avoid for this use case
- Tailwind v4's `open:` variant targets `:popover-open` pseudo-class — works with native popover

**Pitfalls:**
- `popover` creates its own stacking context in the top layer — no z-index battles needed, but `position: fixed` child elements inside may behave unexpectedly
- TypeScript: `popovertarget` and `popover` are not in React's JSX types as of React 19. Workaround: cast via `{...({'popover': 'auto'} as any)}` or add a `.d.ts` global augmentation for `HTMLAttributes`
- Native popover does NOT trap focus — for API keys this is acceptable (no modal semantics needed)
- `starting:open:opacity-0` requires `transition-discrete` behavior — use `transition-[opacity,display]` to get `transition-behavior: allow-discrete`

---

### SC3 — Free-height response panels, page scrolls naturally

**Component targets:**
- `App.tsx` — remove `h-[calc(100vh-57px)]` from the flex container, remove `overflow-y-auto` from `<main>`, change layout to column
- `Panel.tsx` — remove `max-h-64 overflow-y-auto` from response body div; remove `relative` container, move copy button to panel header

**State approach:** None

**Tailwind pattern:**
```tsx
// App.tsx: before
<div className="flex h-[calc(100vh-57px)]">
  <main className="flex-1 overflow-y-auto p-6 space-y-4">
  ...
  <aside className="w-80 ...">

// App.tsx: after (full-page scroll, history becomes drawer in SC4)
<main className="max-w-none p-6 space-y-4">
  <SharedInputs ... />
  {/* user message row with Run button (SC11) */}
  <PanelGrid ... />
</main>
// History drawer rendered as separate fixed element (SC4)
```

In `Panel.tsx`, the success response body becomes:
```tsx
// Remove: max-h-64 overflow-y-auto relative
// Add: none — just a plain div with padding
<div className="rounded border border-gray-700/50 bg-gray-800/50 p-3">
  <p className="text-sm text-gray-100 whitespace-pre-wrap break-words">{result.responseText}</p>
</div>
```

**Pitfalls:**
- Removing `overflow-y-auto` from `<main>` means the page now scrolls at the `<html>`/`<body>` level. This is the goal, but test that the drawer (SC4) uses `fixed` not `sticky`, or it won't anchor to the viewport
- The `<aside>` is eliminated from the layout — its contents (API keys → SC2 popover, history → SC4 drawer) must be fully migrated before removing the aside
- `whitespace-pre-wrap` + no height cap: very long responses will push content far down — this is intentional per the success criterion

---

### SC4 — History as collapsible bottom drawer

**Component targets:**
- `App.tsx` — remove `<aside>`, add `<HistoryDrawer>` as a sibling to `<main>`
- New file: `components/HistoryDrawer.tsx`
- `HistoryPanel.tsx` and `HistoryItem.tsx` — unchanged (render inside drawer)

**State approach:**
- `useState<boolean>` local to `HistoryDrawer` — open/closed state is purely display
- Drawer open state does NOT need to cross boundaries; the Run button does not need to open/close it

**Tailwind pattern:**
```tsx
// HistoryDrawer.tsx structure:
<div className="fixed bottom-0 inset-x-0 z-40">
  {/* Handle / toggle bar — always visible */}
  <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-t border-gray-800 cursor-pointer" onClick={toggle}>
    <div className="flex items-center gap-2">
      <History className="h-4 w-4 text-gray-400" />
      <span className="text-sm text-gray-400">History</span>
      {runs.length > 0 && <span className="text-xs text-gray-600">({runs.length})</span>}
    </div>
    <ChevronUp className={`h-4 w-4 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} />
  </div>

  {/* Drawer content — slides up/down */}
  <div className={`transition-transform duration-300 ease-in-out bg-gray-900 border-t border-gray-800 overflow-y-auto ${open ? 'translate-y-0' : 'translate-y-full'}`}
    style={{ maxHeight: '50vh' }}
  >
    <div className="p-4">
      <HistoryPanel runs={runs} onSetNotes={onSetNotes} />
    </div>
  </div>
</div>
```

**Critical pitfall — layout padding:**
When the drawer is visible, the bottom of `<main>` will be obscured. Add a `pb-16` (handle height) to `<main>` always, and `pb-[calc(50vh+3rem)]` when open — or use a CSS variable. Simpler: always add enough padding to `<body>` or `<main>` so last panel isn't hidden under the drawer handle.

**Pitfalls:**
- `fixed bottom-0 inset-x-0` with `overflow-y-auto` on the panel grid parent: the drawer sits on top of content — must add bottom padding to `<main>` equal to at least the handle height (~44px)
- `translate-y-full` only works when the content div has a defined height or max-height. Without `max-height`, `translate-y-full` is 0px (100% of 0). Solution: set `max-height: 50vh` via inline style or Tailwind `max-h-[50vh]` on the sliding div
- Export button: currently in the `<aside>`. Move it to the drawer handle bar

---

### SC5 — Provider color badges on model selectors

**Component targets:**
- `Panel.tsx` — add badge adjacent to `<select>` in panel header

**State approach:** None — `panel.provider` is already available in props

**Tailwind pattern:**
```tsx
// Provider badge map (define in component or constants):
const PROVIDER_BADGE: Record<Provider, string> = {
  anthropic: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  openai:    'bg-green-500/20  text-green-300  border-green-500/30',
  google:    'bg-blue-500/20   text-blue-300   border-blue-500/30',
}

const PROVIDER_LABEL: Record<Provider, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  google: 'Google',
}

// In render:
<span className={`text-[10px] rounded border px-1.5 py-0.5 font-medium shrink-0 ${PROVIDER_BADGE[panel.provider]}`}>
  {PROVIDER_LABEL[panel.provider]}
</span>
```

Place badge between the `<select>` and the remove `<X>` button. The badge updates automatically when the model selector changes because `panel.provider` is derived from `modelId` in the reducer.

**Pitfalls:**
- Badge must not grow the header row on narrow panels — use `shrink-0` on badge, `min-w-0 flex-1` on the select
- Provider changes when model changes (reducer already handles this) — badge is reactive automatically

---

### SC6 — Token count and latency chips in panel header

**Component targets:**
- `Panel.tsx` — move the chips `div` from below the response body into the panel header row

**State approach:** None — chips are derived from `result` prop

**Tailwind pattern:**
```tsx
// Current location: below response body
// New location: panel header, right side of the model selector row

// Panel header (revised):
<div className="flex items-center justify-between gap-2">
  <div className="flex items-center gap-2 min-w-0 flex-1">
    {/* Provider badge */}
    <span className={`shrink-0 text-[10px] rounded border px-1.5 py-0.5 ${PROVIDER_BADGE[panel.provider]}`}>
      {PROVIDER_LABEL[panel.provider]}
    </span>
    {/* Model select */}
    <select className="min-w-0 flex-1 ..." />
  </div>

  {/* Chips (only when result exists) */}
  {result?.status === 'success' && (
    <div className="flex items-center gap-1 shrink-0">
      <span className="text-[10px] rounded bg-gray-800 px-1.5 py-0.5 text-gray-400 tabular-nums">
        {result.latencyMs}ms
      </span>
      <span className="text-[10px] rounded bg-gray-800 px-1.5 py-0.5 text-gray-400 tabular-nums">
        {result.outputTokens} tok
      </span>
    </div>
  )}

  {/* Remove button */}
  {canRemove && <button ...><X /></button>}
</div>
```

**Pitfalls:**
- Header row can get crowded with 3 columns (badge + select) + chips + X button. Use `min-w-0` + `truncate` on select to let it shrink. Test at 1-panel (full width) vs 3-panel (narrow) breakpoints
- Show chips only for `status === 'success'` — error state doesn't have latency/tokens

---

### SC7 — Diff/highlight toggle for 2+ panels with responses

**Component targets:**
- `PanelGrid.tsx` — add diff toggle button (shown only when 2+ panels have `status === 'success'`)
- `Panel.tsx` — accept `diffHighlightWords?: Set<string>` prop; highlight matching words
- New file: `lib/computeDiff.ts` — pure function taking `Record<panelId, responseText>` → `Record<panelId, Set<string>>`

**State approach:**
- `useState<boolean>` in `PanelGrid` for diff mode on/off — local, no cross-boundary sharing needed
- Computed diff sets are derived synchronously from `panelResults` when `diffMode === true` — no additional state

**Diff algorithm:**
```typescript
// lib/computeDiff.ts
import { diffWords } from 'diff'

/**
 * For each panel, returns the Set of word tokens that appear in that panel's
 * response text but do NOT appear in any other panel's response text.
 * Words are normalised to lowercase for comparison.
 */
export function computeUniqueWords(
  panelTexts: Record<string, string>
): Record<string, Set<string>> {
  const panelIds = Object.keys(panelTexts)

  // Build word token sets per panel
  const tokenSets: Record<string, Set<string>> = {}
  for (const id of panelIds) {
    const tokens = diffWords('', panelTexts[id])
      .filter(c => c.added)
      .flatMap(c => c.value.toLowerCase().split(/\W+/).filter(Boolean))
    tokenSets[id] = new Set(tokens)
  }

  // For each panel, exclude words that appear in any other panel
  const result: Record<string, Set<string>> = {}
  for (const id of panelIds) {
    const otherWords = new Set(
      panelIds
        .filter(otherId => otherId !== id)
        .flatMap(otherId => [...tokenSets[otherId]])
    )
    result[id] = new Set([...tokenSets[id]].filter(w => !otherWords.has(w)))
  }
  return result
}
```

**Rendering unique words in Panel.tsx:**
```tsx
// Accept new prop: uniqueWords?: Set<string>
// In response body rendering, split text into word spans:

function highlightUniqueWords(text: string, uniqueWords: Set<string>) {
  // Use diffWords to tokenise (preserves whitespace)
  const tokens = diffWords('', text).filter(c => c.added)
  // Simpler: just split on word boundaries, wrap matches
  return text.split(/(\b\w+\b)/).map((part, i) => {
    if (uniqueWords.has(part.toLowerCase())) {
      return <mark key={i} className="bg-yellow-500/30 text-yellow-200 rounded-sm px-0.5">{part}</mark>
    }
    return part
  })
}

// Render:
<p className="text-sm text-gray-100 whitespace-pre-wrap break-words">
  {uniqueWords && uniqueWords.size > 0
    ? highlightUniqueWords(result.responseText, uniqueWords)
    : result.responseText}
</p>
```

**Toggle UI (PanelGrid):**
```tsx
const hasMultipleResults = Object.values(panelResults).filter(r => r.status === 'success').length >= 2
const [diffMode, setDiffMode] = useState(false)

{hasMultipleResults && (
  <button
    type="button"
    onClick={() => setDiffMode(m => !m)}
    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border transition-colors ${
      diffMode
        ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300'
        : 'border-gray-700 text-gray-400 hover:text-white'
    }`}
  >
    <Diff className="h-3.5 w-3.5" />
    {diffMode ? 'Diff on' : 'Diff'}
  </button>
)}
```

**Pitfalls:**
- `text.split(/(\b\w+\b)/)` includes empty strings between delimiters — filter them or handle gracefully (empty string won't match any uniqueWord)
- `diffWords` tokenises by whitespace and punctuation. "The," and "The" are different tokens. Normalise by stripping punctuation before adding to Set: `word.replace(/[^\w]/g, '')`
- Very long responses (10k+ words): the split-and-map render is O(n) and should be fast enough synchronously. If perf issues arise, add `useMemo` around the highlighted content
- When `diffMode` turns off, reset to plain text — `diffMode` controls whether `uniqueWords` prop is passed at all
- `lucide-react` icon: use `GitCompare` or `Diff` — verify icon name exists in installed v0.511.0

---

### SC8 — Prominent copy-to-clipboard button in panel header

**Component targets:**
- `Panel.tsx` — move the copy button from inside the response body div (currently `absolute top-2 right-2`) to the panel header row

**State approach:** Local `useState<boolean>` for `copied` already exists — keep it

**Tailwind pattern:**
```tsx
// In panel header (alongside chips and X button):
{result?.status === 'success' && (
  <button
    type="button"
    onClick={handleCopy}
    className="shrink-0 p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
    aria-label="Copy response"
    title="Copy response"
  >
    {copied
      ? <Check className="h-3.5 w-3.5 text-green-400" />
      : <Copy className="h-3.5 w-3.5" />}
  </button>
)}
```

Remove the `relative` wrapper and `absolute` copy button from inside the response body. Remove the `pr-7` padding from `<p>`.

**Pitfalls:**
- The header row now has: badge | select | chips | copy button | X button — 5 elements. On narrow 3-panel grid cards this can overflow. Use `overflow-hidden` + `min-w-0` on the select, and group chips+copy+X behind a secondary flex row on very narrow panels if needed
- Copy button is visible only when `result?.status === 'success'` — it should NOT appear during loading or on empty/error state

---

### SC9 — Focused full-width view, Escape returns to grid

**Component targets:**
- `PanelGrid.tsx` — manage `focusedPanelId: string | null` state
- `Panel.tsx` — add expand button; accept `onExpand` / `onCollapse` props
- New file: `components/PanelFocusOverlay.tsx` — renders the focused panel full-width

**State approach:**
- `useState<string | null>` in `PanelGrid` for `focusedPanelId` — local; no other component needs to know
- Alternative: lift to `App.tsx` if you want the overlay to escape the main layout's padding. Recommendation: lift to `App.tsx` and render `PanelFocusOverlay` as a sibling to `<main>`.

**Implementation pattern:**
```tsx
// PanelFocusOverlay.tsx
// Fixed full-screen overlay; renders the same Panel content

export function PanelFocusOverlay({ panel, result, onClose, ... }) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation() // prevent bubbling to other listeners
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-950/90 backdrop-blur-sm flex flex-col p-6"
      onClick={onClose} // click outside (on backdrop) closes
    >
      <div
        className="flex-1 overflow-y-auto rounded-xl border border-gray-700 bg-gray-900 p-6"
        onClick={e => e.stopPropagation()} // click inside does NOT close
      >
        {/* Reuse Panel's renderBody logic or extract to PanelBody component */}
      </div>
    </div>
  )
}
```

**Escape key conflict analysis:**
- `App.tsx` listens: `(e.metaKey || e.ctrlKey) && e.key === 'Enter'` — Escape does NOT trigger this
- `PanelFocusOverlay` listens: `e.key === 'Escape'` only
- No conflict. Both listeners coexist on `document`. Order doesn't matter because they check different keys.

**Expand button in Panel header:**
```tsx
<button
  type="button"
  onClick={onExpand}
  className="shrink-0 p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
  aria-label="Expand panel"
>
  <Maximize2 className="h-3.5 w-3.5" />
</button>
```

**Pitfalls:**
- Focus management: when overlay opens, move focus inside it (e.g., to the close button or the content div). When overlay closes, return focus to the expand button that triggered it. Use `useRef` to save the trigger element.
- Click-outside detection: wrap the content in a child div with `onClick={e => e.stopPropagation()}` so clicks on the panel content don't trigger the backdrop close
- `z-50` must be above the history drawer `z-40` — verify stacking order
- If `PanelFocusOverlay` is inside `<main>`, it cannot escape `<main>`'s stacking context if `<main>` has `transform` or `filter`. Keep overlay at App level.

---

### SC10 — Temperature slider inline with user message row

**Component targets:**
- `SharedInputs.tsx` — move temperature slider into the same row as (or just below) the user message textarea, remove it as a standalone section

**State approach:** None

**Tailwind pattern:**
The goal is "compact and inline with the user message row." Practical interpretation: a small row directly below the user message textarea, showing label + slider + value. This is essentially what exists now, just relocated from its own `<div>` section into closer proximity to the user message.

```tsx
// SharedInputs layout after SC1 + SC10 changes:
<div className="space-y-2">
  {/* Collapsible system prompt (SC1) */}
  <CollapsibleSystemPrompt ... />

  {/* User message + temperature inline */}
  <div>
    <label className="block text-xs font-medium text-gray-400 mb-1">User Message</label>
    <textarea rows={3} ... />
    {/* Temperature immediately below, same visual group */}
    <div className="flex items-center gap-2 mt-1.5">
      <span className="text-xs text-gray-500 shrink-0">Temp</span>
      <input type="range" min={0} max={1} step={0.1} className="flex-1 accent-blue-500 h-1" />
      <span className="text-xs text-gray-500 w-6 text-right tabular-nums">{temperature.toFixed(1)}</span>
    </div>
  </div>
</div>
```

**Pitfalls:**
- The `@tailwindcss/forms` plugin resets range inputs inconsistently across browsers. The existing `accent-blue-500` workaround handles color but not height. Use `h-1` (4px track height) for compact appearance.
- Temperature is still controlled by `onTemperatureChange` from parent — no prop changes needed

---

### SC11 — Run button inline with user message row

**Component targets:**
- `App.tsx` — restructure the layout so RunButton and Clear button are part of the user message visual row, not a separate section below it
- `SharedInputs.tsx` — remove temperature from its own section (SC10); add `children` or `actions` prop slot, OR move the Run button into `App.tsx` next to the textarea

**Recommended interpretation:** "Inline with user message row" means the Run and Clear buttons are visually grouped with the user message input — either as a right-aligned button block below the textarea, or as a sidebar to it. The simplest production-quality approach is a row immediately below the user message textarea, within the same visual card/section.

**Tailwind pattern:**
```tsx
// In App.tsx, compose the input+action block directly (or accept as children):
<div className="space-y-2">
  <SharedInputs ... />  {/* now contains only systemPrompt + userMessage + temperature */}

  {/* Action row — visually grouped with inputs */}
  <div className="flex items-center gap-2">
    <RunButton onClick={handleRun} disabled={state.isRunning || !canRun} />
    <button type="button" onClick={clear} className="...">
      <RotateCcw className="h-3.5 w-3.5" /> Clear
    </button>
  </div>
</div>
```

The key change is wrapping `<SharedInputs>` and the action row in a single `<div className="space-y-2">` so they read as one unit, rather than being separated by `space-y-4` at the `<main>` level.

**Alternative (textarea with inline button):** Place Run button as an absolute overlay inside the textarea container, bottom-right. This is the "inside" interpretation. It's more complex (absolute positioning, padding-right on textarea to avoid text under button) and less accessible. Prefer the "same visual row" approach.

**Pitfalls:**
- `RunButton` currently uses `w-full` — change to `flex-1` or a fixed width when inline with Clear button (already the case in current App.tsx)
- The keyboard shortcut hint (Cmd+Enter) is currently not displayed in the UI — consider adding it as a hint below the Run button: `<span className="text-xs text-gray-600">⌘↵</span>`

---

## Diff Mode Deep-Dive (SC7)

### What "text present in one panel but not others" means in practice

The semantically correct interpretation for an LLM comparison tool is: highlight **words unique to each panel** — i.e., words that appear in panel A's response but not in any other panel's response. This makes each panel's distinctive vocabulary visible at a glance.

This is NOT a two-string diff (added/removed between panel A and panel B). It is a multi-set exclusion: for each panel, compute `words(panelN) - union(words(allOtherPanels))`.

### Algorithm

1. For each panel with a successful result, tokenise `responseText` into words (lowercase, punctuation-stripped)
2. Build a union set of all words across all other panels
3. The panel's "unique words" = its word set minus the union
4. Highlight those words inline in the response text

**Implementation note:** Use `diff`'s `diffWords` to get consistent tokenisation, or just `text.split(/\b/)` with punctuation stripping. The Set-based exclusion is ~10 lines of pure code.

### Why not a two-string diff?

Two-string diff (`diffWords(panelA, panelB)`) is designed for document comparison (e.g., code review). It produces "added" and "removed" sections that depend on the ORDER of characters, not just presence. For LLM responses that cover the same topic in different words, this produces noisy diffs with almost everything marked as changed. Word-set exclusion is semantically appropriate: it shows vocabulary differentiation, not edit distance.

### Why not a full diff-viewer component?

`react-diff-viewer-continued` and similar components are designed for side-by-side code diffs. They impose a fixed layout (two columns, line numbers) that doesn't fit the N-panel grid. The word-set exclusion approach renders inline highlights within the existing `Panel.tsx` response body — no layout changes required.

### Library recommendation

**Use `diff` (jsdiff) v9.0.0** for the `diffWords` function.
- Minified: 37 KB; gzipped: ~10 KB
- Tree-shakeable (ESM): Vite will only include `diffWords` and its dependencies
- The `diffWords` function returns `Change[]` objects with `{ value, added, removed, count }` — straightforward to use as a tokeniser
- Alternative `fast-diff` (~9.5 KB gzipped) is character-level only, not word-level — unsuitable for this use case

---

## Architecture Patterns

### Layout restructure (touches SC3, SC4, SC11)

The fundamental change: replace the current `flex h-[calc(100vh-57px)]` two-column layout with a single-column scrolling layout + fixed bottom drawer.

```
Before:
<div class="flex h-[calc(100vh-57px)]">
  <main class="flex-1 overflow-y-auto">   ← scroll container
  <aside class="w-80">                    ← fixed sidebar

After:
<main class="p-6 pb-20 space-y-4">       ← natural page scroll
<HistoryDrawer class="fixed bottom-0">   ← fixed drawer
<PanelFocusOverlay class="fixed inset-0"> ← conditional overlay
```

### Component creation summary

| New File | Purpose | SC |
|---|---|---|
| `components/ApiKeyPopover.tsx` | Native popover wrapping ApiKeySection | SC2 |
| `components/HistoryDrawer.tsx` | Fixed bottom drawer with handle | SC4 |
| `components/PanelFocusOverlay.tsx` | Full-screen panel focus overlay | SC9 |
| `lib/computeDiff.ts` | Pure word-set exclusion diff function | SC7 |

### Component modification summary

| File | Changes |
|---|---|
| `App.tsx` | Remove `flex h-[calc(100vh-57px)]` + `<aside>`; add history drawer + focus overlay; group inputs+actions |
| `SharedInputs.tsx` | Add collapse toggle (SC1); move temperature closer (SC10) |
| `Panel.tsx` | Move chips to header (SC6); move copy button to header (SC8); add expand button (SC9); add provider badge (SC5); remove max-h-64 (SC3); accept `uniqueWords` + `onExpand` props |
| `PanelGrid.tsx` | Add diff toggle (SC7); manage focusedPanelId (SC9) |

---

## Recommended Wave Structure for Planning

### Wave 1: Layout foundation (SC3 + SC4 + SC11)
These three are structurally coupled. SC3 requires removing the fixed-height flex container. SC4 requires the drawer replacing the aside. SC11 is a minor layout grouping change that should happen at the same time.

Deliverable: `App.tsx` restructured, `HistoryDrawer.tsx` created, `<aside>` removed.

### Wave 2: Panel header consolidation (SC5 + SC6 + SC8)
All three add elements to the panel header row. Do them together to avoid three separate passes through Panel.tsx.

Deliverable: Panel header shows provider badge + chips + copy button.

### Wave 3: Input area UX (SC1 + SC10)
Both modify `SharedInputs.tsx`. SC1 adds collapse; SC10 compacts the temperature row. Natural companions.

Deliverable: System prompt collapsible; temperature compact.

### Wave 4: API keys popover (SC2)
Depends on Wave 1 (aside must be gone). Header gets the key icon. ApiKeySection content migrated into popover.

Deliverable: `ApiKeyPopover.tsx` + header button.

### Wave 5: Diff mode (SC7)
Depends on Wave 2 (panel response body is stable). Add `computeDiff.ts` + `PanelGrid` toggle + `Panel` highlight rendering.

Deliverable: `lib/computeDiff.ts`, diff toggle in grid, highlight in panel.

### Wave 6: Focused panel overlay (SC9)
Depends on Wave 1 (layout is stable). Can be developed independently of all other waves.

Deliverable: `PanelFocusOverlay.tsx` + expand button in panel + App.tsx overlay rendering.

---

## Common Pitfalls

### Pitfall 1: History drawer hides page content
**What goes wrong:** Fixed drawer handle (~44px) sits over the bottom of the panel grid, obscuring content.
**Fix:** Add `pb-16` to `<main>` (always, for the handle height). When drawer is open add additional padding or rely on user scrolling.

### Pitfall 2: `translate-y-full` on zero-height element
**What goes wrong:** If the drawer content div has no explicit height/max-height, `translate-y-full` = 0px and no animation occurs.
**Fix:** Set `max-h-[50vh]` on the sliding content div.

### Pitfall 3: TypeScript JSX types missing for `popover` attribute
**What goes wrong:** `<div popover="auto">` produces a TS error since React's JSX types don't include the `popover` HTML attribute.
**Fix:** Add to `vite-env.d.ts` or a `.d.ts` file:
```typescript
declare namespace React {
  interface HTMLAttributes<T> {
    popover?: 'auto' | 'manual' | ''
    popovertarget?: string
    popovertargetaction?: 'show' | 'hide' | 'toggle'
  }
}
```

### Pitfall 4: Diff toggle shows stale results after a new Run
**What goes wrong:** `diffMode` stays `true` after a new Run. The new results will be diffed correctly (state is recomputed from `panelResults`), but if panel count changes the old `focusedPanelId` may reference a removed panel.
**Fix:** Reset `diffMode` to `false` on RUN_START — either add `DIFF_MODE_RESET` action, or lift `diffMode` state and reset it in the `handleRun` callback in `App.tsx`. Simpler: keep `diffMode` local to `PanelGrid` and accept an `isRunning` prop; add `useEffect(() => { if (isRunning) setDiffMode(false) }, [isRunning])`.

### Pitfall 5: Panel header row overflow at 3-panel width
**What goes wrong:** At `xl:grid-cols-3` (3 panels), each card is ~340px. With badge + select + chips + copy + X, the header overflows.
**Fix:** Make chips and copy button conditional on space. Practical approach: show chips only on hover or in a second sub-row. Or abbreviate: `1.2s` instead of `1200ms`, `482` instead of `in 482`.

### Pitfall 6: `whitespace-pre-wrap` + diff highlight split
**What goes wrong:** Splitting response text with `text.split(/(\b\w+\b)/)` and wrapping tokens in `<span>` loses whitespace-pre-wrap formatting for whitespace-only tokens.
**Fix:** The regex captures word boundaries and returns non-word characters as separate array elements. The non-word parts (spaces, newlines, punctuation) are rendered as plain strings — `whitespace-pre-wrap` on the parent `<p>` still applies.

---

## Packages to Add

| Package | Version | Purpose | Size (gz) | Justification |
|---------|---------|---------|-----------|---------------|
| `diff` | ^9.0.0 | Word tokenisation + set diff for SC7 | ~10 KB | No viable pure-CSS alternative; fast-diff is char-level only; hand-rolling Myers diff is out of scope |
| `@types/diff` | (dev) | TypeScript types for diff package | 0 | Type safety |

No other packages needed. Native popover (SC2), translate-y drawer (SC4), local state (SC1, SC9, SC4), and inline Tailwind (SC5, SC6, SC8, SC10, SC11) cover everything else.

---

## Sources

### Primary (HIGH confidence — code read directly)
- `/Volumes/Ext/GenAI/PromptLab/src/App.tsx` — current layout structure
- `/Volumes/Ext/GenAI/PromptLab/src/components/Panel.tsx` — existing max-h-64, copy button
- `/Volumes/Ext/GenAI/PromptLab/src/hooks/useLabState.ts` — state shape, LabAction union
- `/Volumes/Ext/GenAI/PromptLab/src/components/SharedInputs.tsx` — temperature slider, system prompt
- `/Volumes/Ext/GenAI/PromptLab/src/index.css` — @plugin directive, @custom-variant dark pattern
- `/tmp/size-check/node_modules/diff/` — installed locally; `diffWords` API verified via `node -e`; minified size 37 KB; gzipped ~10 KB (measured)
- `/tmp/size-check/node_modules/fast-diff/` — verified char-level only, not word-level

### Secondary (MEDIUM confidence — official docs)
- `https://tailwindcss.com/docs/hover-focus-and-other-states` — `open:` and `starting:` variants verified; native popover + `open:opacity-100` pattern confirmed
- `https://tailwindcss.com/blog/tailwindcss-v4` — `starting:` variant, `@starting-style`, CSS-first config confirmed
- `https://github.com/kpdecker/jsdiff#readme` — `diffWords` signature and Change object shape `{value, added, removed, count}` confirmed
- Native HTML Popover API: Baseline Widely Available since April 2025 (Chrome 114+, Firefox 125+, Safari 17+) — confirmed via MDN/caniuse search

### Tertiary (LOW confidence — web search, not directly verified)
- Bottom drawer `translate-y-full` pattern — multiple community articles agree; standard approach
- CSS Anchor Positioning: NOT used (Safari 17+ required for popover anchor, but anchor-positioning itself is still Baseline Newly Available as of 2026; using `position: fixed` instead for popover is safer)

---

## Open Questions

1. **SC9 Panel focus overlay content:** Should the focused overlay reuse `Panel.tsx`'s full component (including model selector, score buttons) or only show the response body? The SC says "expand a single panel" — full panel content seems right, but rendering score buttons in an overlay may be confusing. Recommendation: show response body + copy button + latency chips only; omit model selector and score controls in the overlay.

2. **SC4 Export button placement:** The Export JSON button is currently in the `<aside>`. With the aside removed, it should move to the HistoryDrawer handle bar. Confirm this placement works for the design intent.

3. **SC7 Diff for error panels:** If some panels have errors and some have success, should error panels participate in diff mode? Recommendation: only diff panels with `status === 'success'`; error panels render normally regardless of diff mode.

4. **SC11 Keyboard shortcut hint:** The existing Cmd+Enter shortcut has no visible hint. Phase 7 is a good time to add it near the Run button. Confirm if this is in scope.

---

## Metadata

**Confidence breakdown:**
- Per-criterion component mapping: HIGH (read all source files)
- State approach: HIGH (reducer shape and LabAction union read directly)
- Tailwind v4 patterns: HIGH for utilities; MEDIUM for `starting:` variant animation (browser support is good but the pattern is newer)
- Diff algorithm: HIGH (verified diffWords output format with live Node.js test)
- Popover pattern: HIGH (MDN Baseline confirmed; TypeScript augmentation is known workaround)
- Pitfalls: MEDIUM (identified from code analysis; runtime behaviour unverified until implementation)

**Research date:** 2026-05-18
**Valid until:** 2026-06-18 (Tailwind v4 is stable; diff library is stable; React 19 is stable)
