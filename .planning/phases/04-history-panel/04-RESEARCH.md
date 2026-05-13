# Phase 4: History Panel - Research

**Researched:** 2026-05-13
**Domain:** React UI component composition, local state expand/collapse, timestamp formatting
**Confidence:** HIGH

---

## Summary

Phase 4 is a pure read-only display phase. The `runs` array already exists in `useLabState` and is passed
via `state.runs` in `App.tsx`. No new reducer actions, no new state shape, and no new libraries are
required. The entire implementation is two new component files plus a small change to `App.tsx` to
thread `state.runs` into the aside slot.

The aside slot already has a placeholder `<h2>History</h2>` at `App.tsx:81`. Inserting
`<HistoryPanel runs={state.runs} />` immediately after that element is the only App.tsx change needed.

The design question with the most consequence is expand/collapse strategy. Given the aside is `w-80`
and already scrollable, **multiple-items-open-simultaneously with local `useState` inside each
`HistoryItem`** is the right choice. URL state is unnecessary overhead for session-only history.

**Primary recommendation:** Two components — `HistoryPanel` (list + empty state) and `HistoryItem`
(collapsed row + expanded detail) — both in `src/components/`, both self-contained, no new dependencies.

---

## Standard Stack

No new libraries required. Everything needed is already installed.

### Core (already in project)
| Library/Feature | Version | Purpose | Why Sufficient |
|-----------------|---------|---------|----------------|
| React `useState` | 19.1.0 | Expand/collapse toggle per item | No external state needed |
| `MODEL_CONFIGS` (src/constants/models.ts) | — | Map `modelId` → human label | Already imported by Panel.tsx |
| `lucide-react` | 0.511.0 | ChevronDown/ChevronRight toggle icon | Already a project dep |
| Tailwind CSS v4 | 4.1.5 | Styling | Established project pattern |
| Native `Intl.DateTimeFormat` / `Date` | Browser API | Timestamp display | No library needed |

### What NOT to add
- `date-fns`, `dayjs`, `moment` — overkill for a single timestamp format call
- `@radix-ui/react-collapsible` — a plain `<details>` or controlled `div` is sufficient for the
  simple expand/collapse needed here; Radix adds bundle weight with no UX gain at this scope
- `framer-motion` — the phase spec says nothing about animation; keep it out

---

## Architecture Patterns

### File Layout
```
src/
└── components/
    ├── HistoryPanel.tsx     # receives runs: Run[], renders list or empty state
    └── HistoryItem.tsx      # receives run: Run, manages its own open/closed state
```

No subdirectory needed. The project has flat `src/components/` for all components.

### Pattern: Controlled Expand/Collapse via Local useState

Each `HistoryItem` owns its own open state. The parent never needs to know which items are open.
Multiple items can be open simultaneously — useful for comparing two runs side by side.

```typescript
// src/components/HistoryItem.tsx
import { useState } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { MODEL_CONFIGS } from '../constants/models'
import type { Run } from '../types'

export default function HistoryItem({ run }: { run: Run }) {
  const [open, setOpen] = useState(false)
  // ...
}
```

### Pattern: HistoryPanel renders list or empty state

```typescript
// src/components/HistoryPanel.tsx
import HistoryItem from './HistoryItem'
import type { Run } from '../types'

export default function HistoryPanel({ runs }: { runs: Run[] }) {
  if (runs.length === 0) {
    return (
      <p className="text-xs text-gray-600 text-center py-4">
        No runs yet. Hit Run to start comparing.
      </p>
    )
  }
  return (
    <div className="space-y-2">
      {runs.map(run => (
        <HistoryItem key={run.id} run={run} />
      ))}
    </div>
  )
}
```

### App.tsx Integration Point

```typescript
// App.tsx — replace the existing div.mt-6 block with:
<div className="mt-6">
  <h2 className="text-sm font-medium text-gray-400 mb-4">History</h2>
  <HistoryPanel runs={state.runs} />
</div>
```

`state.runs` is newest-first (RUN_COMPLETE prepends), so iteration order in `runs.map` is already
reverse-chronological — no `.slice().reverse()` needed.

### Anti-Patterns to Avoid
- **Lifting expand state to App.tsx:** Unnecessary. No other component needs to know which history
  items are open.
- **URL params for expand state:** Session-only history has no sharing use case. URL state adds
  complexity with zero benefit.
- **Re-reading from `panelResults`:** The collapsed view MUST read from `run.panels`, not from
  `state.panelResults`. `panelResults` reflects only the most recent run; the whole point of history
  is immutable per-run snapshots.
- **Storing expanded IDs in a Set in HistoryPanel:** Slightly more complex than per-item `useState`
  with no benefit for this scope.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Human-readable timestamps | Custom format function | `new Date(run.timestamp).toLocaleTimeString()` | One line, locale-aware, zero bugs |
| Model display names | Re-derive from modelId string | `MODEL_CONFIGS[result.modelId].label` | Already the pattern in Panel.tsx |
| Icon for open/close toggle | SVG string literal | `ChevronRight` / `ChevronDown` from `lucide-react` | Already a project dep, consistent with RunButton etc |

---

## Common Pitfalls

### Pitfall 1: Reading panelResults instead of run.panels
**What goes wrong:** Expanded detail shows the most recent run's responses for ALL items, because
`state.panelResults` is a flat Record overwritten on each run.
**Why it happens:** `panelResults` is the "live" results cache; `run.panels` is the immutable snapshot.
**How to avoid:** `HistoryItem` receives the `run: Run` prop and reads exclusively from `run.panels`.
Never pass `panelResults` to history components.
**Warning signs:** Expanding an old run shows the same text as the latest run.

### Pitfall 2: Timestamp as raw epoch number
**What goes wrong:** History shows `1747184400000` instead of a readable time.
**Why it happens:** `run.timestamp` is `Date.now()` (milliseconds since epoch).
**How to avoid:** `new Date(run.timestamp).toLocaleTimeString()` for compact display in collapsed view;
optionally prepend `new Date(run.timestamp).toLocaleDateString()` in expanded view for full context.
**Warning signs:** Numbers appear in the UI where a time label should be.

### Pitfall 3: Score display crashes on null
**What goes wrong:** Rendering `run.panels[i].score` directly when it is `null` (Phase 4 default).
**Why it happens:** Phase 5 sets scores; in Phase 4, all scores are `null`. Passing `null` to a
component expecting a number causes a runtime error or unexpected output.
**How to avoid:** Always guard: `score !== null ? score : '—'` or render nothing when null.
**Warning signs:** Blank or crashed panels in expanded view.

### Pitfall 4: Long responseText overflows the aside
**What goes wrong:** Expanded response text overflows `w-80` aside and breaks layout.
**Why it happens:** `whitespace-pre-wrap` on long unbroken strings.
**How to avoid:** Apply `break-words` (same as Panel.tsx uses) and cap with `max-h-32 overflow-y-auto`
in the expanded history detail so the aside stays scrollable rather than growing unbounded.
**Warning signs:** Horizontal overflow on the aside in tests with long model responses.

### Pitfall 5: User message preview needs character cap, not word count
**What goes wrong:** Word-count truncation cuts mid-word on languages without spaces.
**Why it happens:** `split(' ')` is English-centric.
**How to avoid:** Character-based slice: `userMessage.slice(0, 80) + (userMessage.length > 80 ? '…' : '')`.
80 characters fits one full line in `w-80` at `text-xs`. This is simpler and more predictable than
a word-count approach.

### Pitfall 6: Tailwind v4 dark: utilities require class="dark" on html
**What goes wrong:** `dark:text-gray-400` has no effect.
**Why it happens:** Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *))` generates selectors
that only activate when an ancestor has `class="dark"`. The project hardcodes `class="dark"` on
`<html>` in `index.html` — this is already correct, but new components must not strip or override it.
**Warning signs:** Dark classes appear in generated CSS but never apply.

---

## Code Examples

### Timestamp Formatting
```typescript
// Collapsed view: compact time only
const time = new Date(run.timestamp).toLocaleTimeString(undefined, {
  hour: '2-digit',
  minute: '2-digit',
})
// Example output: "2:34 PM"

// Expanded view: full date + time
const full = new Date(run.timestamp).toLocaleString()
// Example output: "5/13/2026, 2:34:00 PM"
```
Source: MDN Web Docs — `Date.prototype.toLocaleTimeString`, native browser API, no library needed.

### User Message Preview (80-char cap)
```typescript
function truncate(text: string, max = 80): string {
  return text.length > max ? text.slice(0, max) + '…' : text
}
```

### Score Display (null-safe)
```typescript
// In collapsed row or expanded detail:
{panel.score !== null ? (
  <span className="rounded bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-300">
    {panel.score}/5
  </span>
) : null}
```
Phase 5 adds the scoring UI that sets scores; Phase 4 simply never renders the badge when score is null.

### Collapsed Row Layout (HistoryItem)
```typescript
// Collapsed: full-width clickable row
<button
  type="button"
  onClick={() => setOpen(o => !o)}
  className="w-full flex items-start gap-2 rounded-md p-2 text-left
             hover:bg-gray-800/60 transition-colors"
>
  {open
    ? <ChevronDown className="h-3 w-3 mt-0.5 shrink-0 text-gray-500" />
    : <ChevronRight className="h-3 w-3 mt-0.5 shrink-0 text-gray-500" />
  }
  <div className="flex-1 min-w-0 space-y-0.5">
    <p className="text-[10px] text-gray-500">{time}</p>
    <p className="text-xs text-gray-300 truncate">{truncate(run.userMessage, 80)}</p>
    <div className="flex flex-wrap gap-1">
      {run.panels.map(p => (
        <span key={p.panelId} className="text-[10px] rounded bg-gray-800 px-1.5 py-0.5 text-gray-400">
          {MODEL_CONFIGS[p.modelId].label}
        </span>
      ))}
    </div>
  </div>
</button>
```

### Expanded Detail Panel
```typescript
// Expanded: shown below the collapsed row when open===true
{open && (
  <div className="mt-1 ml-5 space-y-3 border-l border-gray-800 pl-3">
    {/* Inputs captured at run time */}
    <div className="space-y-1">
      <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wide">System Prompt</p>
      <p className="text-xs text-gray-300 whitespace-pre-wrap break-words">
        {run.systemPrompt || <span className="text-gray-600 italic">none</span>}
      </p>
    </div>
    <div className="space-y-1">
      <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wide">User Message</p>
      <p className="text-xs text-gray-300 whitespace-pre-wrap break-words">{run.userMessage}</p>
    </div>
    <p className="text-[10px] text-gray-600">Temperature: {run.temperature}</p>

    {/* Per-panel responses */}
    {run.panels.map(p => (
      <div key={p.panelId} className="space-y-1">
        <p className="text-[10px] font-medium text-gray-400">
          {MODEL_CONFIGS[p.modelId].label}
          {p.score !== null && (
            <span className="ml-2 text-gray-500">{p.score}/5</span>
          )}
        </p>
        {p.status === 'error' ? (
          <p className="text-xs text-red-400">{p.errorMessage}</p>
        ) : (
          <div className="rounded border border-gray-800 bg-gray-900 p-2
                          max-h-32 overflow-y-auto">
            <p className="text-xs text-gray-300 whitespace-pre-wrap break-words">
              {p.responseText}
            </p>
          </div>
        )}
      </div>
    ))}
  </div>
)}
```

---

## Existing Component Reuse

| Existing Component | Reuse in Phase 4? | Notes |
|-------------------|-------------------|-------|
| `Panel.tsx` | No — do not reuse | Panel is wired to live `PanelConfig` + `panelResults`; history needs a read-only snapshot display. Copying the visual patterns (border, bg, text classes) is fine but sharing the component is wrong. |
| `MODEL_CONFIGS` (constants/models.ts) | Yes — import directly | `MODEL_CONFIGS[p.modelId].label` is the correct way to get a human label, same as Panel.tsx already does. |
| `lucide-react` icons | Yes — `ChevronRight`, `ChevronDown` | Already a dep; consistent with existing icon usage (X, Loader2, AlertCircle). |

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Dedicated accordion library (e.g., Headless UI Disclosure) | Plain `useState` boolean per item | No new dep, trivial implementation, sufficient for this scope |
| `date-fns format()` | `Date.toLocaleTimeString()` with options | No new dep, locale-aware, correct |

---

## Open Questions

None blocking. All decisions are resolvable from the codebase and requirements.

1. **Score display format in collapsed row (HIST-02)**
   - What we know: Score is `null` for all Phase 4 runs. HIST-02 says "per-panel scores (if set)".
   - Recommendation: Omit score entirely from collapsed row in Phase 4 (render nothing when null).
     Phase 5 adds scoring UI; at that point the score badge can appear naturally because the guard
     `score !== null` will start evaluating true.

2. **System prompt "none" case**
   - What we know: `systemPrompt` can be empty string (`''`) since `SharedInputs` has no required
     value. App.tsx passes `systemPrompt || undefined` to API but stores raw value in `Run`.
   - Recommendation: Show italic "none" placeholder when `run.systemPrompt === ''` in expanded view.

---

## Sources

### Primary (HIGH confidence)
- Direct codebase inspection — `src/App.tsx`, `src/hooks/useLabState.ts`, `src/types/index.ts`,
  `src/components/Panel.tsx`, `src/components/ApiKeySection.tsx`, `src/constants/models.ts`,
  `src/index.css`, `package.json`
- MDN Web API — `Date.prototype.toLocaleTimeString` / `toLocaleString` — native browser API,
  no version concern

### Secondary (MEDIUM confidence)
- Project memory (`project_promptlab.md`) — confirmed Tailwind v4 dark variant behavior,
  critical pitfall list, architecture decisions

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all dependencies inspected directly from package.json and source
- Architecture: HIGH — component structure derived from existing codebase patterns
- Pitfalls: HIGH — derived from direct code analysis, not speculation
- Timestamp formatting: HIGH — native browser API, no library needed

**Research date:** 2026-05-13
**Valid until:** 2026-06-13 (stable stack, no fast-moving deps for this phase)
