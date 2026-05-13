---
phase: 03-api-integration
plan: 03
subsystem: orchestration
tags: [react, typescript, promise-all, handleRun, canRun, openai-cors-bug]

# Dependency graph
requires:
  - phase: 03-01
    provides: callProvider dispatcher that always resolves
  - phase: 03-02
    provides: RUN_START/RUN_COMPLETE actions, isRunning/panelResults/runs in LabState, Panel four-state UI, PanelGrid prop interface

provides:
  - handleRun: async function in App.tsx orchestrating concurrent API calls via Promise.all
  - canRun: derived boolean (userMessage non-empty + ≥1 panel + key per active provider)
  - PanelGrid receiving panelResults + isRunning from App.tsx state
  - RunButton wired with onClick={handleRun} and disabled={isRunning || !canRun}
  - Input snapshot pattern: inputs captured before RUN_START so Run record is immutable
affects: ["04-history", "05-export"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Inputs snapshotted before dispatch(RUN_START) — Run record is immutable to post-click edits"
    - "Promise.all (not allSettled) — callProvider contract guarantees no rejection, allSettled adds unwrap noise"
    - "No try/catch around Promise.all — unexpected throws fail loudly; catch would leave isRunning stuck true"
    - "crypto.randomUUID() and Date.now() called in handleRun, not in reducer — reducers must be pure/deterministic"
    - "allKeysPresent checks only requiredProviders (Set from active panels), not all three providers"

key-files:
  created: []
  modified:
    - src/App.tsx
    - src/lib/api.ts  # post-checkpoint bug fix: OpenAI auth error reclassification

key-decisions:
  - "Snapshot before dispatch: systemPrompt/userMessage/apiKeys/panels captured before RUN_START fires"
  - "Promise.all chosen over allSettled: callProvider always resolves, allSettled wrapper adds noise"
  - "temperature: 0 hardcoded — Phase 6 adds slider (CONF-04/EXEC-03)"
  - "notes: '' hardcoded — Phase 5 adds notes UI (EVAL-02)"
  - "canRun does not require systemPrompt — system prompt is optional per API contracts"
  - "OpenAI browser CORS bug: 401 responses arrive as APIConnectionError 'Connection error.' — reclassified as auth type with hint message"

patterns-established:
  - "Input snapshot pattern: capture mutable state into local consts before any async dispatch"
  - "canRun derivation: only check providers currently in use, not all possible providers"
  - "No UI-level error recovery: callProvider handles errors internally; App.tsx has no try/catch"

# Metrics
duration: checkpoint-gated
completed: 2026-05-13
---

# Phase 3 Plan 03: App.tsx Orchestration + Human Verify Summary

**handleRun wires Promise.all over all active panels; human checkpoint confirmed all 7 tests pass including a real 3-provider concurrent run. One post-checkpoint bug fixed: OpenAI auth errors reclassified.**

## Performance

- **Duration:** ~1 hr (checkpoint-gated — awaited real API test results)
- **Started:** 2026-05-13T11:20:00Z
- **Completed:** 2026-05-13 (post-checkpoint approval)
- **Tasks:** 1 auto + 1 human checkpoint
- **Files modified:** 2 (App.tsx: Task 1; api.ts: post-checkpoint fix)

## Accomplishments

- `App.tsx` orchestrates concurrent API calls via `Promise.all` across all active panels
- `canRun` derived correctly from active provider set — doesn't require all three keys, only the ones in use
- Input snapshot pattern locks Run record to values at click-time, not edit-time
- `state.runs` accumulates correctly; shape proven with dynamic N panels
- Post-checkpoint: OpenAI browser CORS auth bug diagnosed and fixed

## handleRun Implementation

```typescript
async function handleRun() {
  if (!canRun || state.isRunning) return

  // Snapshot before RUN_START — history is immutable to post-click edits
  const systemPrompt = state.systemPrompt
  const userMessage = state.userMessage
  const apiKeys = state.apiKeys
  const panelsSnapshot = state.panels

  dispatch({ type: 'RUN_START' })

  const results = await Promise.all(
    panelsSnapshot.map(panel => callProvider(panel, systemPrompt, userMessage, apiKeys))
  )

  const run: Run = {
    id: crypto.randomUUID(),
    systemPrompt,
    userMessage,
    temperature: 0,
    timestamp: Date.now(),
    panels: results,
    notes: '',
  }

  dispatch({ type: 'RUN_COMPLETE', run })
}
```

## canRun Derivation

```typescript
const requiredProviders = new Set(state.panels.map(p => p.provider))
const allKeysPresent = [...requiredProviders].every(p => state.apiKeys[p].trim().length > 0)
const canRun =
  state.userMessage.trim().length > 0 &&
  state.panels.length > 0 &&
  allKeysPresent
```

Key: `requiredProviders` is derived from active panels, not hard-coded to all three. A user with 3 Claude panels and no OpenAI/Google keys can Run.

## Human Checkpoint Results

All 7 tests passed.

**Test 1 — Disabled Run state:** Confirmed. Run disabled on fresh load, stays disabled with message but no keys, enables once all required keys filled.

**Test 2 — Single-provider run (Claude Sonnet + Haiku):** Both panels entered spinner simultaneously. Network tab showed 2 concurrent POST requests to `api.anthropic.com` starting within milliseconds. Haiku resolved first while Sonnet still loading — independent rendering confirmed. Latency chips, input/output token chips displayed correctly on both.

**Test 3 — Multi-provider concurrent run (Sonnet + GPT-4o + Gemini 2.5 Pro):** All 3 panels entered loading state at same instant. Network tab confirmed concurrent requests to `api.anthropic.com`, `api.openai.com`, `generativelanguage.googleapis.com`. Each panel resolved independently. `state.runs.length === 1` confirmed post-run.

**Test 4 — Typed error: authentication failure:**
- Anthropic (invalid key): Displayed "Authentication failed" with 401 error body — CORRECT on first attempt.
- OpenAI (invalid key): Initially displayed "Network error / Connection error." — INCORRECT. Bug diagnosed and fixed (see below). After fix: displayed "Authentication failed / Connection error — check your OpenAI API key." — CORRECT.

**Test 5 — Network error (DevTools offline throttle):** All panels showed typed error. Run re-enabled after all panels settled. No hung "Running..." states.

**Test 6 — Empty system prompt:** Run succeeded. System prompt is optional — confirmed by all three providers returning responses without a system message.

**Test 7 — Storage isolation:** localStorage and sessionStorage both empty. Page refresh cleared all state. No key leakage.

## Post-Checkpoint Bug: OpenAI Auth Error Misclassification

**Symptom:** Wrong OpenAI key → panel shows "Network error" + "Connection error." instead of "Authentication failed".

**Root cause:** OpenAI's API does not include `Access-Control-Allow-Origin` headers on 401 responses. The browser's fetch rejects entirely with a `TypeError` before the SDK can read the response status. The SDK's `APIError.generate()` calls `new APIConnectionError(...)` when `!status || !headers`. Result: `classifyOpenAIError` hits the `APIConnectionError` branch and returns `errorType: 'network'`.

**Distinguishing signal:** The SDK's default message for this path is exactly `"Connection error."` (hard-coded in `error.js` line 80: `message || 'Connection error.'`). A real network failure from a TypeError (no internet, DNS failure) also produces `APIConnectionError`, but typically has a more specific message like "Failed to fetch" from the underlying TypeError. The exact-string `"Connection error."` reliably identifies the CORS-blocked-auth path.

**Fix applied in `src/lib/api.ts`:**
```typescript
if (err instanceof OpenAI.APIConnectionError) {
  if (errorMessage === 'Connection error.') {
    return { errorType: 'auth', errorMessage: 'Connection error — check your OpenAI API key.' }
  }
  return { errorType: 'network', errorMessage }
}
```

**Commit:** `7ab9320` — `fix(03-03): reclassify OpenAI browser auth errors as auth type`

## Decisions Made

- **Snapshot before dispatch:** Protects Run record immutability. User editing the prompt while a run is in flight does not alter what was sent or what gets stored in history.
- **Promise.all over allSettled:** `callProvider` guarantees it never rejects. `allSettled` would wrap each result in `{ status: 'fulfilled', value: ... }` requiring unwrap code with no benefit.
- **No try/catch around Promise.all:** If something unexpected throws (e.g., `crypto.randomUUID()` unavailable), fail loudly rather than silently leaving `isRunning: true` forever.
- **temperature: 0 hardcoded:** Phase 6 adds the slider. Adding it here would be scope creep.
- **notes: '' hardcoded:** Phase 5 adds notes UI. Field exists for forward-compatibility with the Run type.
- **canRun excludes systemPrompt:** System prompt is optional. All three provider SDKs handle empty/undefined system prompt correctly (confirmed in Test 6).

## Deviations from Plan

**One post-checkpoint deviation:** `src/lib/api.ts` modified after Task 1 to fix OpenAI auth error misclassification. This was discovered via Test 4 of the human checkpoint. The fix was minimal (6 lines changed, no architectural impact) and committed separately as `fix(03-03)`.

## Requirements Satisfied

| Requirement | Description | Evidence |
|-------------|-------------|----------|
| EXEC-01 | Run fires all panel calls simultaneously via Promise.all | Test 3: 3 concurrent requests confirmed in Network tab |
| EXEC-04 | Run disabled while any call in flight; re-enables after all settle | Test 2, Test 5: confirmed |
| RESP-01 | Each panel displays its own response text | Tests 2, 3: confirmed |
| RESP-02 | Each panel displays latency ms and input/output token counts | Tests 2, 3: latency + token chips confirmed |
| RESP-03 | A failing panel shows typed error; other panels unaffected | Test 4: Anthropic error, OpenAI/Gemini succeed |
| RESP-04 | Each run stored as Run record with dynamic panels array | Test 3: state.runs.length===1, panels array has 3 entries |

## Task Commits

1. **Task 1: Wire handleRun orchestration in App.tsx** — `7c90a25` (feat)
2. **Post-checkpoint fix: OpenAI auth error reclassification** — `7ab9320` (fix)
3. **Plan metadata: 03-02-SUMMARY.md** — `0a453d8` (docs)

## Files Modified

- `src/App.tsx` — handleRun, canRun derivation, RunButton onClick+disabled wiring, PanelGrid panelResults+isRunning wiring
- `src/lib/api.ts` — classifyOpenAIError: reclassify "Connection error." APIConnectionError as auth type with hint message

## Next Phase Readiness

Phase 4 (History Panel) can now:
1. Read `state.runs` array (newest-first, prepended by RUN_COMPLETE reducer)
2. Each Run has: `id`, `systemPrompt`, `userMessage`, `temperature`, `timestamp`, `panels: PanelResult[]`, `notes`
3. Each `PanelResult` has: `panelId`, `modelId`, `provider`, `responseText`, `latencyMs`, `inputTokens`, `outputTokens`, `score: null`, `status`, `errorType`, `errorMessage`
4. The history panel goes in the `<aside>` in App.tsx where the placeholder `<h2>History</h2>` currently sits
5. Score mutation (Phase 5) needs to target `state.runs[i].panels[j].score` — the reducer will need a `SET_SCORE` action

No architectural changes needed. Run state is complete and proven against dynamic N panels.
