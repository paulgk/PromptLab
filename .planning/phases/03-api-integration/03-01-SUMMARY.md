---
phase: 03-api-integration
plan: 01
subsystem: api
tags: [anthropic, openai, google, genai, sdk, browser, latency, error-classification]

# Dependency graph
requires:
  - phase: 01-shell-infrastructure
    provides: Vite + vite-plugin-node-polyfills enabling browser-safe SDK imports
  - phase: 02-input-surface
    provides: PanelConfig, PanelResult, ApiKeys types in src/types/index.ts
provides:
  - callProvider(panel, systemPrompt, userMessage, apiKeys): Promise<PanelResult> — uniform result shape for all 3 providers
  - Per-provider error classification into auth/rateLimit/network/generic
  - Browser-safe client instantiation for Anthropic and OpenAI SDKs
  - Latency measurement in integer milliseconds around SDK call only
affects:
  - 03-02 (useLabState hook — wires callProvider via Promise.all)
  - 03-03 (run execution orchestration)
  - 05-export (reads PanelResult fields)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Client instantiation inside per-provider function (never at module scope) to avoid key lock-in and dangerouslyAllowBrowser side effects
    - callProvider always resolves — errors caught and returned as PanelResult with status 'error', never re-thrown
    - Four error types: auth, rateLimit, network, generic — mapped from typed SDK error classes or HTTP status codes
    - score/errorType/errorMessage always present with null (not undefined) on non-applicable paths

key-files:
  created:
    - src/lib/api.ts
  modified: []

key-decisions:
  - "Client instantiated inside each call function, not at module scope — prevents key lock-in and avoids dangerouslyAllowBrowser triggering at import time"
  - "callProvider never throws — Promise.all over N panels cannot fail due to one panel's error"
  - "score: null (not undefined) in PanelResult — JSON.stringify silently drops undefined"
  - "errorType: null and errorMessage: null on success paths (not omitted, not empty string)"
  - "responseText: '' on error paths (not null — type says string)"
  - "inputTokens: 0 and outputTokens: 0 on error paths (not null — type says number)"
  - "Latency on error is elapsed time until throw, not zero — preserves signal (fast 401 vs slow timeout)"

patterns-established:
  - "Provider switch pattern: callProvider dispatches to callAnthropic/callOpenAI/callGoogle; exhaustive switch on Provider union catches missing providers at compile time"
  - "Error classifier pattern: one classifyXError(err: unknown) per provider returning typed errorType + errorMessage"
  - "Browser SDK pattern: dangerouslyAllowBrowser: true on Anthropic and OpenAI only; Google SDK has no such flag"

# Metrics
duration: 1min
completed: 2026-05-13
---

# Phase 3 Plan 1: API Provider Dispatcher Summary

**Single `callProvider` function dispatching to Anthropic/OpenAI/Google SDKs with browser-safe client instantiation, typed error classification, and integer-millisecond latency measurement — always resolves with a `PanelResult`, never throws**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-05-13T11:11:15Z
- **Completed:** 2026-05-13T11:12:16Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Created `src/lib/api.ts` (237 lines) with single exported `callProvider` function and three unexported per-provider implementations
- Encoded all provider quirks: Anthropic `system` as top-level param, OpenAI system pushed into `messages` array, Google `config.systemInstruction` and `config.maxOutputTokens`
- Implemented three error classifiers mapping typed SDK errors/HTTP status codes to `auth | rateLimit | network | generic`

## Task Commits

Each task was committed atomically:

1. **Task 1: Create src/lib/api.ts with callProvider function and per-provider implementations** - `0b41b9e` (feat)

## Files Created/Modified

- `src/lib/api.ts` — callProvider dispatcher, callAnthropic/callOpenAI/callGoogle implementations, three error classifiers

## callProvider Contract

**Signature:** `callProvider(panel: PanelConfig, systemPrompt: string, userMessage: string, apiKeys: ApiKeys): Promise<PanelResult>`

**Return type:** Always `PanelResult` — function never throws or rejects. Errors are caught inside each provider function and returned as `PanelResult` with `status: 'error'`.

**Error types (errorType field):**
- `'auth'` — invalid/missing API key (401/403 or SDK AuthenticationError)
- `'rateLimit'` — rate limit exceeded (429 or SDK RateLimitError)
- `'network'` — connection failure (SDK APIConnectionError or TypeError)
- `'generic'` — all other errors

**Provider error classification mapping:**

| errorType | Anthropic | OpenAI | Google |
|-----------|-----------|--------|--------|
| auth | `Anthropic.AuthenticationError` | `OpenAI.AuthenticationError` | `GoogleApiError` with status 401 or 403 |
| rateLimit | `Anthropic.RateLimitError` | `OpenAI.RateLimitError` | `GoogleApiError` with status 429 |
| network | `Anthropic.APIConnectionError` | `OpenAI.APIConnectionError` | `TypeError` (covers fetch failures and 503-as-CORS) |
| generic | all others | all others | all others |

## dangerouslyAllowBrowser Configuration

- **Anthropic:** `new Anthropic({ apiKey, dangerouslyAllowBrowser: true })` — required, hard runtime error without it
- **OpenAI:** `new OpenAI({ apiKey, dangerouslyAllowBrowser: true })` — required, hard runtime error without it
- **Google:** `new GoogleGenAI({ apiKey })` — no flag, SDK has no such option

## Response Extraction per Provider

**Anthropic:**
```typescript
msg.content.filter(b => b.type === 'text').map(b => (b as { type: 'text'; text: string }).text).join('')
inputTokens: msg.usage.input_tokens
outputTokens: msg.usage.output_tokens
```

**OpenAI:**
```typescript
text: completion.choices[0].message.content ?? ''
inputTokens: completion.usage?.prompt_tokens ?? 0
outputTokens: completion.usage?.completion_tokens ?? 0
```

**Google:**
```typescript
text: response.text ?? ''
inputTokens: response.usageMetadata?.promptTokenCount ?? 0
outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0
```

## Decisions Made

- Client instantiation inside each call function (not at module scope) — prevents API key lock-in at import time and avoids `dangerouslyAllowBrowser` side effects before user has entered a key
- `callProvider` never throws — this is the contract `Promise.all` in Plan 03 relies on; a single failing panel cannot cause the entire run to reject
- `score: null` (not `undefined`) — `JSON.stringify` silently drops `undefined`, which would corrupt the export
- `errorType: null` / `errorMessage: null` on success (not omitted, not empty string) — full `PanelResult` shape always populated
- `responseText: ''` on error (not null) — type is `string`; `inputTokens: 0` / `outputTokens: 0` on error (not null) — type is `number`
- Latency on error is elapsed time to throw, not zero — preserves diagnostic signal

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None — all three SDKs were already installed (`package.json` confirmed `@anthropic-ai/sdk`, `openai`, `@google/genai`). TypeScript compilation and ESLint passed on first attempt. All grep correctness anchors produced specified match counts.

## User Setup Required

None - no external service configuration required for this plan.

## Next Phase Readiness

- `callProvider` is ready for Plan 03-02 (`useLabState` hook) to call via `Promise.all` across all panels
- PanelResult shape is fully typed and all fields always populated — no partial objects
- Error classification is complete — UI can branch on `result.status === 'error'` and `result.errorType` without defensive checks
- Google SDK confirmed as `@google/genai` v2.1.0 with `ai.models.generateContent` API shape (not the legacy `@google/generative-ai`)

---
*Phase: 03-api-integration*
*Completed: 2026-05-13*
