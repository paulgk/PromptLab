# Phase 5: Evaluation + Export — Research

**Researched:** 2026-05-14
**Domain:** React state management, browser Clipboard API, browser file download, JSON serialization
**Confidence:** HIGH — all findings verified against live codebase + official MDN docs

---

## Summary

Phase 5 adds four user-facing features on top of the existing run/history infrastructure: per-panel scoring (1–5), per-run notes, copy-to-clipboard, and JSON export. The codebase is already structurally ready: `PanelResult.score` is typed `1|2|3|4|5|null`, `Run.notes` is typed `string`, and `HistoryItem` already has the score-display guard. No type changes are needed.

The implementation has two independent concerns. State mutation (scoring, notes) requires two new reducer actions and callback wiring from App through Panel and HistoryItem. I/O operations (clipboard, export) are pure browser-API calls with no state dependency beyond reading existing state; they can be implemented as thin utility functions.

**Primary recommendation:** Implement in dependency order — reducer actions first, then UI controls that dispatch them, then clipboard and export which only read state. All four requirements can be shipped as changes to five files: `useLabState.ts`, `Panel.tsx`, `HistoryItem.tsx`, `App.tsx`, and a new `exportRuns.ts` utility.

---

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19 | State/UI | Already used |
| TypeScript | — | Type safety | Already used |
| Tailwind CSS v4 | — | Styling | Already used, @tailwindcss/vite plugin |
| lucide-react | — | Icons | Already used (Copy icon available) |

### Browser APIs (no install needed)
| API | Purpose | Availability |
|-----|---------|-------------|
| `navigator.clipboard.writeText(text)` | Copy text to clipboard | Widely available since 2020; requires HTTPS or localhost |
| `Blob` + `URL.createObjectURL` + `<a download>` | Trigger file download | Universally supported |
| `JSON.stringify(data, null, 2)` | Serialize export payload | Native |

### No new npm dependencies required.

---

## Architecture Patterns

### What already exists (do not re-build)

```
src/types/index.ts
  PanelResult.score: 1|2|3|4|5|null   ← already correct type
  Run.notes: string                    ← already present
  Run.panels: PanelResult[]            ← already correct shape

src/hooks/useLabState.ts
  labReducer                           ← add SET_SCORE, SET_NOTES cases here

src/components/HistoryItem.tsx
  {p.score !== null && `· ${p.score}/5`} ← score display already wired; renders automatically once score is set

src/App.tsx
  handleRun() creates Run with notes: '' ← notes start empty, correct
```

### Recommended project structure additions

```
src/
├── hooks/
│   └── useLabState.ts     # add SET_SCORE, SET_NOTES actions
├── components/
│   ├── Panel.tsx          # add score selector + copy button (only when result exists)
│   └── HistoryItem.tsx    # add notes display in expanded view
├── lib/
│   └── exportRuns.ts      # NEW: pure function, takes Run[], triggers download
└── App.tsx                # wire onSetScore, onSetNotes, onExport callbacks; add Export button
```

### Pattern 1: SET_SCORE reducer action

**What:** Mutates `runs[i].panels[j].score` for the matching run + panel.
**When to use:** User clicks a score button on a live Panel or in HistoryItem.

Key design decision: score must be set on the **run record** (immutable history), not on live `panelResults`. The `panelResults` map is a transient rendering cache reset on every `RUN_START`. Scores set via `panelResults` would vanish on the next run.

```typescript
// Shape of the action
{ type: 'SET_SCORE'; runId: string; panelId: string; score: 1|2|3|4|5 }

// Reducer case
case 'SET_SCORE':
  return {
    ...state,
    runs: state.runs.map(run =>
      run.id !== action.runId ? run : {
        ...run,
        panels: run.panels.map(p =>
          p.panelId !== action.panelId ? p : { ...p, score: action.score }
        ),
      }
    ),
  }
```

### Pattern 2: SET_NOTES reducer action

**What:** Sets `runs[i].notes` for the matching run.
**When to use:** User edits the notes textarea for a run.

```typescript
// Shape of the action
{ type: 'SET_NOTES'; runId: string; notes: string }

// Reducer case
case 'SET_NOTES':
  return {
    ...state,
    runs: state.runs.map(run =>
      run.id !== action.runId ? run : { ...run, notes: action.notes }
    ),
  }
```

### Pattern 3: Score control placement

Score controls belong in **Panel.tsx** (for the live most-recent run) AND in **HistoryItem.tsx** (for historical runs). However, Panel.tsx does not have `runId` today — it receives `result?: PanelResult` and `isLoading`. To dispatch `SET_SCORE`, Panel needs to know the `runId` of the current run.

**Solution:** Pass `currentRunId: string | null` as a new prop to Panel. It is `null` before the first run and while `isRunning`. App already has `state.runs[0]?.id` after `RUN_COMPLETE`.

```typescript
// Panel.tsx new props
onSetScore?: (score: 1|2|3|4|5) => void   // called when user clicks a score button
// caller (App/PanelGrid) closes over runId before passing down

// Score selector UI — render only when result exists and status === 'success'
const SCORES = [1, 2, 3, 4, 5] as const
{result && result.status === 'success' && (
  <div className="flex gap-1 mt-2">
    {SCORES.map(s => (
      <button
        key={s}
        type="button"
        onClick={() => onSetScore?.(s)}
        className={`text-xs px-2 py-0.5 rounded ${
          result.score === s
            ? 'bg-blue-600 text-white'
            : 'bg-gray-800 text-gray-400 hover:text-white'
        }`}
      >
        {s}
      </button>
    ))}
  </div>
)}
```

### Pattern 4: Notes field placement

Notes are **per-run and shared across panels**, so they belong in `HistoryItem.tsx` in the expanded view, not in Panel.tsx. Each `HistoryItem` receives an `onSetNotes` callback.

```typescript
// HistoryItem new prop
onSetNotes: (notes: string) => void

// In expanded section, after temperature line:
<div>
  <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wide">Notes</p>
  <textarea
    value={run.notes}
    onChange={e => onSetNotes(e.target.value)}
    placeholder="Add notes…"
    className="w-full text-xs text-gray-300 bg-gray-900 border border-gray-800 rounded p-1.5 resize-none"
    rows={2}
  />
</div>
```

HistoryPanel also needs an `onSetNotes` prop and passes it down. App dispatches `SET_NOTES`.

### Pattern 5: Copy-to-clipboard

```typescript
// Source: MDN navigator.clipboard.writeText
async function handleCopy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    // optional: show transient "Copied!" state for 1.5s
  } catch {
    // clipboard unavailable (non-HTTPS or permission denied)
  }
}
```

**Where:** Copy button in Panel.tsx, rendered inside `renderBody()` when `result?.status === 'success'`. Uses lucide `Copy` icon (already in package).

**HTTPS note:** Vite dev server runs on `localhost` which is treated as a secure context — clipboard works in dev. Production must be served over HTTPS.

### Pattern 6: JSON export

```typescript
// src/lib/exportRuns.ts
import type { Run } from '../types'

export function exportRuns(runs: Run[]): void {
  const json = JSON.stringify(runs, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `promptlab-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)  // release memory immediately after click
}
```

**Where called from:** Export button in App.tsx header or beside History heading. Reads `state.runs` directly.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Star/rating widget | Custom star SVGs | 5 plain buttons with active highlight | Simpler, keyboard-accessible, matches existing dark UI |
| File download | Server round-trip | Blob + createObjectURL + anchor | Pure browser, no server needed |
| Copy feedback state | Global toast system | Local `useState` in Panel with timeout | Phase 5 scope; toast system is Phase 7 (UX overhaul) |
| Clipboard polyfill | `document.execCommand('copy')` | `navigator.clipboard.writeText` | execCommand is deprecated; app is HTTPS/localhost only |

---

## Common Pitfalls

### Pitfall 1: `undefined` vs `null` in JSON.stringify

**What goes wrong:** `JSON.stringify` **silently drops** object keys whose value is `undefined`. A score stored as `undefined` disappears from the export entirely, violating EXPO-02.

**Why it happens:** JavaScript distinguishes `undefined` (no value) from `null` (explicit absence). JSON has no `undefined`.

**How to avoid:** `PanelResult.score` is already typed `1|2|3|4|5|null` (never `undefined`). The initial value in `Run` construction is `null`. As long as `SET_SCORE` never assigns `undefined` and the initial state never uses `undefined`, no issue. Verify: `score: null` not `score: undefined` in wherever `PanelResult` objects are constructed (in `callProvider` in `src/lib/api.ts`).

**Warning sign:** Export JSON missing `score` key entirely for unscored panels.

### Pitfall 2: Scoring `panelResults` instead of `runs`

**What goes wrong:** `panelResults` is reset to `{}` on every `RUN_START`. Scores written there are lost when the user runs again.

**Why it happens:** `panelResults` feels like the natural place because it's what Panel reads from. But it is ephemeral rendering cache, not persistent history.

**How to avoid:** `SET_SCORE` must mutate `state.runs`, not `state.panelResults`. Panel reads the score from the `result` prop — App must sync `panelResults` with `runs[0].panels` OR Panel reads its score from the runs array. The cleanest approach: after `SET_SCORE`, `panelResults` is re-derived from `runs[0]` so Panel always reflects the persisted value.

**Simplest correct approach:** After `SET_SCORE`, also update `panelResults` in the same reducer case so Panel re-renders with the new score without needing a separate data path:

```typescript
case 'SET_SCORE': {
  const updatedRuns = state.runs.map(run => ...)  // as above
  // Re-sync panelResults from the updated most-recent run
  const latestRun = updatedRuns[0]
  const panelResults = latestRun
    ? Object.fromEntries(latestRun.panels.map(p => [p.panelId, p]))
    : state.panelResults
  return { ...state, runs: updatedRuns, panelResults }
}
```

### Pitfall 3: Clipboard in non-secure context

**What goes wrong:** `navigator.clipboard` is `undefined` outside HTTPS / localhost. The button click throws a TypeError.

**How to avoid:** Guard the call:
```typescript
if (navigator.clipboard) {
  await navigator.clipboard.writeText(text)
}
```
Vite dev server on localhost is a secure context — this is a non-issue in development. In production, serve over HTTPS.

### Pitfall 4: Forgetting `URL.revokeObjectURL`

**What goes wrong:** Each export call allocates memory for a Blob URL. Without revocation, these accumulate in the browser tab's lifetime.

**How to avoid:** Call `URL.revokeObjectURL(url)` immediately after `a.click()`. The browser schedules the download before releasing the URL.

### Pitfall 5: Notes textarea in collapsed HistoryItem

**What goes wrong:** If notes are only editable in the expanded view, the user must open each history item to add/edit notes. This is the intended UX but must be explicit in the implementation — do not render the textarea in the collapsed button row.

**How to avoid:** Notes textarea renders only inside the `{open && ...}` block.

### Pitfall 6: PanelGrid does not propagate `onSetScore`

**What goes wrong:** `PanelGrid` is an intermediary between App and Panel. If `onSetScore` is not threaded through PanelGrid's props, Panel can't dispatch it.

**How to avoid:** Add `onSetScore: (panelId: string, score: 1|2|3|4|5) => void` to PanelGrid's Props interface. App closes over the current `runs[0].id` when constructing the callback.

---

## Code Examples

### SET_SCORE and SET_NOTES in useLabState.ts

```typescript
// Source: codebase analysis + standard React reducer pattern
export type LabAction =
  // ... existing actions ...
  | { type: 'SET_SCORE'; runId: string; panelId: string; score: 1|2|3|4|5 }
  | { type: 'SET_NOTES'; runId: string; notes: string }

// In labReducer:
case 'SET_SCORE': {
  const updatedRuns = state.runs.map(run =>
    run.id !== action.runId ? run : {
      ...run,
      panels: run.panels.map(p =>
        p.panelId !== action.panelId ? p : { ...p, score: action.score }
      ),
    }
  )
  const latestRun = updatedRuns.find(r => r.id === action.runId)
  const panelResults = latestRun && state.runs[0]?.id === action.runId
    ? Object.fromEntries(latestRun.panels.map(p => [p.panelId, p]))
    : state.panelResults
  return { ...state, runs: updatedRuns, panelResults }
}
case 'SET_NOTES':
  return {
    ...state,
    runs: state.runs.map(run =>
      run.id !== action.runId ? run : { ...run, notes: action.notes }
    ),
  }
```

### Copy button in Panel.tsx

```typescript
// Source: MDN Clipboard API + codebase pattern
import { Copy, Check } from 'lucide-react'
import { useState } from 'react'

// Inside renderBody(), after the response div, when result.status === 'success':
const [copied, setCopied] = useState(false)

async function handleCopy() {
  if (!navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(result.responseText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  } catch { /* silent */ }
}

// In JSX:
<button
  type="button"
  onClick={handleCopy}
  className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
  aria-label="Copy response"
>
  {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
</button>
```

### Export utility (src/lib/exportRuns.ts)

```typescript
// Source: MDN Blob + URL.createObjectURL
import type { Run } from '../types'

export function exportRuns(runs: Run[]): void {
  const json = JSON.stringify(runs, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `promptlab-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
}
```

### Wiring in App.tsx

```typescript
// Dispatch callbacks to pass down
const currentRunId = state.runs[0]?.id ?? null

// To PanelGrid:
onSetScore={(panelId, score) => {
  if (currentRunId) dispatch({ type: 'SET_SCORE', runId: currentRunId, panelId, score })
}}

// Export button (in header or beside History heading):
<button onClick={() => exportRuns(state.runs)} disabled={state.runs.length === 0}>
  Export
</button>
```

---

## State Analysis: What Is and Isn't Needed

### New state fields required: NONE

Both `score: 1|2|3|4|5|null` and `notes: string` already exist in the types. The `Run` record created in `handleRun()` already sets `notes: ''`. No type changes are needed.

### New reducer actions required: 2

- `SET_SCORE` — mutates `runs[i].panels[j].score`
- `SET_NOTES` — mutates `runs[i].notes`

### Components to modify: 4

| Component | Change |
|-----------|--------|
| `useLabState.ts` | Add SET_SCORE, SET_NOTES to LabAction union + reducer |
| `Panel.tsx` | Add score selector (5 buttons) + copy button; new props: `onSetScore`, `onCopy` optional |
| `HistoryItem.tsx` | Add notes textarea in expanded view; new prop: `onSetNotes` |
| `App.tsx` | Wire dispatch for SET_SCORE, SET_NOTES; add Export button; thread callbacks through PanelGrid |
| `PanelGrid.tsx` | Thread `onSetScore` prop to Panel |

### New files: 1

- `src/lib/exportRuns.ts` — pure function, no dependencies on React

---

## Dependency Order

Tasks must be implemented in this order due to data flow dependencies:

```
1. useLabState.ts — SET_SCORE + SET_NOTES actions
   (nothing else can dispatch these until they exist in the reducer)

2. exportRuns.ts — pure utility, no dependencies
   (can be built any time, depends only on Run type)

3. Panel.tsx — score selector + copy button
   (needs SET_SCORE to exist; copy is independent but logically grouped)

4. PanelGrid.tsx — thread onSetScore prop
   (needed so Panel can receive the callback from App)

5. HistoryItem.tsx — notes textarea + score display (already present)
   (needs SET_NOTES to exist)

6. HistoryPanel.tsx — thread onSetNotes prop
   (needed so HistoryItem can receive the callback from App)

7. App.tsx — wire all callbacks + Export button
   (must come last; depends on all above being ready)
```

---

## Minimal Plan: 4 Requirements → Tasks

**EVAL-01** (per-panel score 1–5):
- Task A: Add SET_SCORE to reducer
- Task B: Add score selector UI to Panel.tsx + wire through PanelGrid + App

**EVAL-02** (per-run notes):
- Task C: Add SET_NOTES to reducer
- Task D: Add notes textarea to HistoryItem expanded view + wire through HistoryPanel + App

**EXPO-01** (copy to clipboard):
- Task E: Add copy button to Panel.tsx (can bundle with Task B)

**EXPO-02** (JSON export):
- Task F: Create exportRuns.ts utility
- Task G: Add Export button to App.tsx

Minimum viable breakdown: **5 tasks** (A+E bundled into B; C+D are separate; F+G are separate).

---

## Open Questions

1. **Score on error panels:** The spec says "after the run completes, user can assign a score." Error panels have `status === 'error'` and `responseText === ''`. Should score controls appear on error panels? The success criteria says "each panel's score control is independent" without mentioning errors. Recommendation: hide score controls on error panels (only render when `result.status === 'success'`). This is consistent with there being nothing to score.

2. **HistoryItem score controls:** The spec says scores appear on history cards (EVAL-01 success criterion). Does this mean scores are only settable in history, only in the live panel, or both? The most user-friendly approach is both: set score immediately after a run in the live panel, and also be able to change it later in history. Recommendation: add score controls in both places. The same SET_SCORE action handles both cases.

3. **Notes in live panel area vs history only:** The spec says notes "appear in the expanded history view." This implies notes are only set/visible in HistoryItem expanded view, not in the main panel area. Recommendation: notes textarea only in HistoryItem expanded view.

---

## Sources

### Primary (HIGH confidence)
- Live codebase (`src/types/index.ts`, `src/hooks/useLabState.ts`, `src/components/Panel.tsx`, `src/components/HistoryItem.tsx`, `src/App.tsx`) — direct inspection
- [MDN: Clipboard.writeText()](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText) — API signature, security requirements, error handling
- [MDN: URL.createObjectURL()](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static) — file download pattern

### Secondary (MEDIUM confidence)
- [MDN: Blob](https://developer.mozilla.org/en-US/docs/Web/API/Blob) — Blob constructor with type option

### Tertiary (LOW confidence — not needed, patterns are well-established)
- None required; all critical patterns verified with primary sources

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified in package.json and live source files
- Architecture patterns: HIGH — derived from direct codebase reading, no guesswork
- Reducer patterns: HIGH — standard React reducer, matches existing code style
- Browser APIs (clipboard, download): HIGH — verified against MDN
- Null/undefined JSON pitfall: HIGH — stated in prior decisions, confirmed by JS spec

**Research date:** 2026-05-14
**Valid until:** 2026-08-14 (stable browser APIs; React 19 reducer patterns are stable)
