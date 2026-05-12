# Architecture Patterns

**Project:** PromptLab
**Domain:** React + Vite SPA, AI prompt testing tool
**Researched:** 2026-05-12
**Confidence:** HIGH (project spec is fully defined; Anthropic SDK shape is well-documented)

---

## Component Tree

The app has one screen. There is no routing. The component hierarchy follows a two-column layout:
left column is the input/control surface, right column is the history panel.

```
App
├── ApiKeyBanner                  # top bar: key input + "lives only in this session" notice
├── Layout (two-column wrapper)
│   ├── PromptWorkspace           # left column — the active prompt editor
│   │   ├── ModelSelector         # <select> for claude-sonnet-4-5 / claude-haiku-4-5
│   │   ├── SystemPromptField     # <textarea> for system prompt
│   │   ├── UserMessageField      # <textarea> for user message
│   │   ├── RunButton             # triggers API call; shows loading state
│   │   └── ResponsePanel         # shows result of most recent run
│   │       ├── ResponseText      # the assistant's output text
│   │       ├── RunMetadata       # latency (ms), input_tokens, output_tokens, model, timestamp
│   │       ├── EvaluationForm    # score (1–5 stars/radio) + notes textarea + Save button
│   │       └── ResponseActions   # Copy to Clipboard button
│   └── HistoryPanel              # right column — session run list
│       ├── HistoryToolbar        # Export JSON button + run count badge
│       └── HistoryList
│           └── HistoryItem[]     # one card per run: truncated prompts, score badge, expand toggle
│               └── HistoryItemDetail  # expanded: full prompts + response + metadata
└── DarkModeToggle                # top-right; toggles Tailwind dark class on <html>
```

**Ownership rules:**
- `App` owns all session state and passes down via props + callbacks.
- No global state library needed. The app is one screen; prop depth never exceeds three levels.
- `ResponsePanel` is conditionally rendered — only after the first run in the session.
- `HistoryItem` manages its own `isExpanded` toggle locally (UI state, not session state).

---

## State Shape

### Top-level state in `App`

All of this lives in `useState` / `useReducer` hooks in `App`. Nothing is written to
localStorage, sessionStorage, or any external store.

```typescript
// The API key — never leaves React state
apiKey: string                          // controlled input value, default ""

// Active prompt inputs (the "scratchpad")
draftPrompt: {
  systemPrompt: string                  // textarea value
  userMessage:  string                  // textarea value
  model:        "claude-sonnet-4-5" | "claude-haiku-4-5"
}

// The run currently being displayed in ResponsePanel
// null = no run yet this session
activeRunId: string | null              // UUID, references runs[]

// Loading / error state for the current API call
runState: {
  status: "idle" | "loading" | "streaming" | "done" | "error"
  error:  string | null
}

// The full session history (append-only during session)
runs: Run[]
```

### The `Run` record — fully specified

This is the core data model. Every API invocation produces one `Run`.

```typescript
interface Run {
  // Identity
  id:          string          // crypto.randomUUID() at call time

  // Inputs (snapshot at time of run — immutable after creation)
  model:        "claude-sonnet-4-5" | "claude-haiku-4-5"
  systemPrompt: string
  userMessage:  string

  // Timing
  startedAt:    number         // Date.now() before fetch begins (Unix ms)
  completedAt:  number         // Date.now() after final response token (Unix ms)
  latencyMs:    number         // completedAt - startedAt

  // API response (populated on success)
  responseText:  string        // full assistant message text
  inputTokens:   number        // response.usage.input_tokens
  outputTokens:  number        // response.usage.output_tokens
  stopReason:    string        // response.stop_reason ("end_turn" | "max_tokens" | etc.)

  // Evaluation (user-supplied, mutable)
  score:  1 | 2 | 3 | 4 | 5 | null   // null = not yet scored
  notes:  string                       // default ""

  // Status
  status: "success" | "error"
  errorMessage: string | null          // null on success
}
```

**Why inputs are snapshotted:** The user may edit the system prompt while reviewing a
past run. The history record must reflect what was actually sent, not the current editor value.

**Why score/notes are mutable:** The user evaluates after seeing the response; these fields
are updated in-place on the run record via `setRuns` (map over array, update matching id).

### Derived / local state (not in App)

| Component | Local state | Why local |
|-----------|------------|-----------|
| `HistoryItem` | `isExpanded: boolean` | Pure UI toggle, no other component cares |
| `EvaluationForm` | `draftScore`, `draftNotes` | Controlled inputs before Save is clicked |
| `DarkModeToggle` | `isDark: boolean` | Adds/removes `dark` class on `<html>`, self-contained |

---

## Data Flow: The "Run" Action

Step-by-step from button click to history update.

```
1. USER clicks Run button
   └─ RunButton calls onRun() callback (prop from App)

2. App: validate preconditions
   ├─ apiKey is non-empty          → if empty: show inline error, abort
   ├─ userMessage is non-empty     → if empty: show inline error, abort
   └─ runState.status !== "loading" → prevent double-submit

3. App: create a pending Run record
   ├─ id = crypto.randomUUID()
   ├─ snapshot draftPrompt (model, systemPrompt, userMessage)
   ├─ startedAt = Date.now()
   ├─ responseText = "", inputTokens = 0, outputTokens = 0
   ├─ status = "loading", score = null, notes = ""
   └─ setRuns(prev => [pendingRun, ...prev])   // prepend so newest is first

4. App: set runState = { status: "loading", error: null }
   └─ set activeRunId = id

5. App: call Anthropic SDK
   ├─ const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
   ├─ const response = await client.messages.create({
   │      model: draftPrompt.model,
   │      max_tokens: 4096,
   │      system: draftPrompt.systemPrompt,   // omitted if empty string
   │      messages: [{ role: "user", content: draftPrompt.userMessage }]
   │   })
   └─ [OPTION: use messages.stream() for streaming — see note below]

6. On SUCCESS response:
   ├─ completedAt = Date.now()
   ├─ Extract:
   │   ├─ responseText = response.content[0].text
   │   ├─ inputTokens  = response.usage.input_tokens
   │   ├─ outputTokens = response.usage.output_tokens
   │   ├─ stopReason   = response.stop_reason
   │   └─ latencyMs    = completedAt - startedAt
   ├─ setRuns(prev => prev.map(r =>
   │      r.id === id
   │        ? { ...r, status: "success", responseText, inputTokens,
   │                  outputTokens, stopReason, completedAt, latencyMs }
   │        : r
   │   ))
   └─ setRunState({ status: "done", error: null })

7. On ERROR:
   ├─ setRuns(prev => prev.map(r =>
   │      r.id === id
   │        ? { ...r, status: "error", errorMessage: err.message, completedAt: Date.now() }
   │        : r
   │   ))
   └─ setRunState({ status: "error", error: err.message })

8. ResponsePanel re-renders
   └─ Reads runs.find(r => r.id === activeRunId) and displays result

9. USER fills in EvaluationForm and clicks Save
   ├─ EvaluationForm calls onSave({ score, notes }) callback
   └─ App: setRuns(prev => prev.map(r =>
          r.id === activeRunId ? { ...r, score, notes } : r
        ))

10. USER clicks Export JSON
    └─ HistoryToolbar calls onExport() → JSON.stringify(runs, null, 2)
       → Blob download via URL.createObjectURL
```

**Note on streaming:** `messages.stream()` streams tokens incrementally. For v1 this adds
complexity (chunking responseText in state, handling stream events). Recommended: start with
non-streaming `messages.create()` for simplicity. Add streaming in a later phase — the state
shape above accommodates it by adding `runState.status = "streaming"` which already exists.

**Note on `dangerouslyAllowBrowser`:** The Anthropic SDK requires this flag when instantiated
outside a Node.js environment. It is not a security bypass — it is an acknowledgment that
the API key will be visible in browser memory. The PROJECT.md documents this as an accepted
constraint for v1.

---

## Build Order

Phases derived from dependency order: each phase produces a working, runnable app state.

### Phase 1 — Shell + Infrastructure
Build nothing functional. Establish the scaffolding everything else mounts into.

- Vite + React + TypeScript + Tailwind CSS project init
- Dark mode toggle wired to `<html>` class
- Two-column layout skeleton (CSS/Tailwind structure only)
- `App` component with all state declarations (empty/null initial values)
- TypeScript `Run` interface defined in `types.ts`

**Why first:** All later phases import from this foundation. Dark mode must be established
before any component uses Tailwind `dark:` classes.

### Phase 2 — Input Surface (no API yet)
Build the left column fully, wired to state, but Run button is a no-op stub.

- `ApiKeyBanner` — controlled input, notice text
- `ModelSelector` — dropdown wired to `draftPrompt.model`
- `SystemPromptField` — textarea wired to `draftPrompt.systemPrompt`
- `UserMessageField` — textarea wired to `draftPrompt.userMessage`
- `RunButton` — renders, shows loading state, calls stub `onRun`

**Why second:** These are pure controlled components with no async logic. Getting them right
before the API integration reduces debugging surface.

### Phase 3 — API Integration + Response Display
Connect the Run button to the Anthropic API. Display a result.

- Anthropic SDK installed (`@anthropic-ai/sdk`)
- `useRun` custom hook (or inline in App) implementing the Data Flow above
- `ResponsePanel` + `ResponseText` + `RunMetadata` components
- Error display in `ResponsePanel`
- `runState` loading/error states reflected in `RunButton` (spinner, disabled)

**Why third:** This is the core value delivery. Everything before supports it; everything
after enhances it.

### Phase 4 — History Panel
Render the session run list.

- `HistoryPanel` + `HistoryToolbar` + `HistoryList`
- `HistoryItem` with expand/collapse toggle
- `HistoryItemDetail` (expanded view: full prompts + response + metadata)
- Run count badge in toolbar

**Why fourth:** Depends on the `runs[]` array being populated (Phase 3). History is a
read-only projection of state that already exists.

### Phase 5 — Evaluation + Export
Add the scoring and export features.

- `EvaluationForm` — score radio/stars + notes textarea + Save button
- Score badge on `HistoryItem`
- Export JSON button in `HistoryToolbar` (Blob download)
- Copy to clipboard button in `ResponseActions`

**Why fifth:** Evaluation writes back to `Run.score` and `Run.notes`. These fields exist
in the type definition from Phase 1, but the UI to populate them is deferred until history
works correctly.

### Phase 6 — Polish
- Keyboard shortcut: Cmd/Ctrl+Enter to trigger Run
- Empty state illustrations (no runs yet)
- Tailwind refinements, spacing, typography
- Vercel deploy configuration (`vercel.json` if needed; likely zero-config)

---

## Component Communication Summary

```
App (owns all session state)
  │
  ├── props down: apiKey, draftPrompt, runs, runState, activeRunId
  │
  ├── callbacks up: onApiKeyChange, onPromptChange, onRun, onSave, onExport
  │
  ├── PromptWorkspace receives: draftPrompt, runState, activeRun (derived)
  │   └── passes subset to each child
  │
  └── HistoryPanel receives: runs[], activeRunId, onExport
      └── passes individual Run to each HistoryItem
```

No React Context, no Zustand, no Redux. The component tree is shallow enough that prop
drilling is the simplest, most readable solution. If state logic grows (streaming, multiple
concurrent requests), extract to `useSessionStore` with `useReducer` — the state shape
above maps cleanly to a reducer pattern.

---

## Key Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| `App` as single state owner | One screen, shallow tree; no need for global store |
| `Run` record is immutable on creation except `score`/`notes` | Inputs must not change retroactively; evaluation is the only valid post-hoc mutation |
| Non-streaming for v1 | Reduces async complexity; streaming is an enhancement, not a foundation |
| Anthropic client instantiated per-call | Keeps `apiKey` out of module scope; client is cheap to construct |
| `crypto.randomUUID()` for run IDs | Available in all modern browsers; no library needed |
| Score stored as `1\|2\|3\|4\|5\|null` not `number` | Constrains valid values in the type; `null` distinguishes "not scored" from "scored 0" |

---

## Sources

- Anthropic SDK browser support and `dangerouslyAllowBrowser` flag: training knowledge (HIGH confidence — SDK behavior is stable and well-documented)
- `messages.create()` response shape (`usage.input_tokens`, `usage.output_tokens`, `stop_reason`, `content[0].text`): training knowledge (HIGH confidence)
- React `useState`/`useReducer` patterns for single-screen apps: training knowledge (HIGH confidence — React 18+ stable APIs)
- Vite static build + Vercel zero-config deployment: training knowledge (HIGH confidence — standard setup)
- `crypto.randomUUID()` browser availability: training knowledge (HIGH confidence — available in all modern browsers, no polyfill needed)
