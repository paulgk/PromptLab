# Phase 3: API Integration + Response — Research

**Researched:** 2026-05-13
**Domain:** Browser-direct LLM API integration (Anthropic, OpenAI, Google) with concurrent execution, response display, and typed error classification
**Confidence:** HIGH — all findings verified against installed package type definitions in node_modules

---

## Summary

Phase 3 wires three provider SDKs into a concurrent Promise.all execution model, replaces the Panel placeholder div with real response UI, and stores each completed run in session state. All three SDKs are already installed at pinned versions: `@anthropic-ai/sdk@0.41.0`, `openai@5.3.0`, `@google/genai@2.1.0`.

The API surface for non-streaming calls across all three providers is straightforward. The primary implementation work is: (1) a provider-dispatching `callProvider()` factory function, (2) per-panel loading state threaded through the reducer, (3) typed error classification using each SDK's error class hierarchy, and (4) a response UI section inside `Panel.tsx`.

CORS is confirmed for Anthropic and OpenAI. For Google, the `@google/genai@2.1.0` SDK ships a dedicated web bundle (`dist/web/index.mjs`) selected automatically by Vite via the `"browser"` field in `package.json`. It requires no `dangerouslyAllowBrowser` flag and no proxy. However, intermittent 503 errors on `generativelanguage.googleapis.com` have been reported by some browser callers; these manifest as CORS errors because the server-side 503 response omits CORS headers, making the browser misread the failure as a policy block. This is a Google infrastructure issue, not a code issue. The architecture decision to call browser-direct is confirmed valid.

**Primary recommendation:** Build one `callProvider(panel, inputs, apiKeys)` async function with a `switch` on provider that calls each SDK's non-streaming method, wraps with a latency timer, normalizes the response into `PanelResult`, and classifies errors using `instanceof` checks against each SDK's typed error classes. Drive all panel state via reducer actions rather than local component state.

---

## Standard Stack

All packages are already installed. No additional installs required.

### Core (Installed)

| Package | Installed Version | Purpose |
|---------|------------------|---------|
| `@anthropic-ai/sdk` | 0.41.0 | Anthropic Claude API client |
| `openai` | 5.3.0 | OpenAI GPT API client |
| `@google/genai` | 2.1.0 | Google Gemini API client (new unified SDK) |

### SDK Browser Requirements

| SDK | Browser Flag Required | Notes |
|-----|----------------------|-------|
| `@anthropic-ai/sdk` | `dangerouslyAllowBrowser: true` — hard runtime error without it | Set in client factory, never at module scope |
| `openai` | `dangerouslyAllowBrowser: true` — runtime error without it | Same pattern as Anthropic |
| `@google/genai` | None — no browser check in the SDK | SDK ships a dedicated web bundle; Vite picks it up automatically |

### No New Installs

```bash
# Nothing to install — all SDKs already present
```

---

## API Reference (Verified from node_modules type definitions)

### Anthropic SDK — `client.messages.create()`

**Client construction:**
```typescript
// Source: @anthropic-ai/sdk/src/client.ts (installed)
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: apiKey,
  dangerouslyAllowBrowser: true,
})
```

**Non-streaming call:**
```typescript
// Source: @anthropic-ai/sdk/resources/messages/messages.d.ts (installed)
const message = await client.messages.create({
  model: 'claude-sonnet-4-5',      // ModelId string
  max_tokens: 4096,                  // required field, no default
  system: systemPrompt,              // top-level optional string
  messages: [{ role: 'user', content: userMessage }],
})
```

**Response extraction:**
```typescript
// message.content is ContentBlock[] — TextBlock has .text and .type === 'text'
const text = message.content
  .filter(b => b.type === 'text')
  .map(b => (b as TextBlock).text)
  .join('')

const inputTokens = message.usage.input_tokens   // number
const outputTokens = message.usage.output_tokens  // number
const stopReason = message.stop_reason            // 'end_turn' | 'max_tokens' | ...
```

**Error classes (from `@anthropic-ai/sdk/error.d.ts`):**
```
AnthropicError
└── APIError (has .status, .headers, .error, .request_id)
    ├── AuthenticationError     (401)
    ├── PermissionDeniedError   (403)
    ├── RateLimitError          (429)
    ├── InternalServerError     (5xx)
    └── ...
└── APIConnectionError (network failure — no status)
└── APIConnectionTimeoutError
└── APIUserAbortError
```

---

### OpenAI SDK — `client.chat.completions.create()`

**Client construction:**
```typescript
// Source: openai/src/client.ts (installed)
import OpenAI from 'openai'

const client = new OpenAI({
  apiKey: apiKey,
  dangerouslyAllowBrowser: true,
})
```

**Non-streaming call:**
```typescript
// Source: openai/resources/chat/completions/completions.d.ts (installed)
const completion = await client.chat.completions.create({
  model: 'gpt-4o',
  max_tokens: 4096,
  messages: [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ],
})
```

**Response extraction:**
```typescript
// Source: openai/resources/chat/completions/completions.d.ts (installed)
const text = completion.choices[0].message.content ?? ''
// completion.usage is CompletionUsage | undefined
const inputTokens = completion.usage?.prompt_tokens ?? 0
const outputTokens = completion.usage?.completion_tokens ?? 0
```

Note: `usage` is typed as optional on the response (`usage?: CompletionUsage`). Treat as 0 if absent.

**Error classes (from `openai/core/error.d.ts`):**
```
OpenAIError
└── APIError (has .status, .headers, .error, .request_id)
    ├── AuthenticationError     (401)
    ├── PermissionDeniedError   (403)
    ├── RateLimitError          (429)
    ├── InternalServerError     (500+)
    ├── APIConnectionError      (network)
    ├── APIConnectionTimeoutError
    └── APIUserAbortError
```

The class names and structure mirror Anthropic's SDK exactly (same author pattern). Import from `openai` directly.

---

### Google GenAI SDK — `ai.models.generateContent()`

**Client construction:**
```typescript
// Source: @google/genai/dist/genai.d.ts (installed)
// No dangerouslyAllowBrowser needed — SDK has no browser restriction check
import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: apiKey })
```

**Non-streaming call:**
```typescript
// Source: @google/genai/dist/genai.d.ts (installed)
// systemInstruction lives in config, not in contents
const response = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: userMessage,             // string or Content[]
  config: {
    systemInstruction: systemPrompt, // ContentUnion — string accepted
    maxOutputTokens: 4096,
  },
})
```

**Response extraction:**
```typescript
// response.text is a computed getter — returns first candidate's text parts joined
const text = response.text ?? ''

// usageMetadata is GenerateContentResponseUsageMetadata (class, not interface)
const inputTokens = response.usageMetadata?.promptTokenCount ?? 0
const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0
```

**Error class:** `ApiError` (exported directly from `@google/genai`)
```typescript
import { ApiError } from '@google/genai'
// ApiError has .status (number) and .message (string)
// No separate AuthenticationError / RateLimitError sub-classes in the public export
// Classify by .status: 401 = auth, 429 = rate limit, else generic
```

The Google SDK does NOT export named typed sub-classes like Anthropic/OpenAI do. Error classification for Google must use `status` code branching inside an `instanceof ApiError` catch block.

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── lib/
│   └── api.ts              # callProvider() — all SDK invocations live here
├── hooks/
│   └── useLabState.ts      # Add PANEL_LOADING, PANEL_RESULT, PANEL_ERROR actions
├── components/
│   ├── Panel.tsx           # Replace h-32 placeholder with response display
│   └── RunButton.tsx       # Add onClick prop
└── App.tsx                 # Wire onClick → dispatch → callProvider
```

### Pattern 1: Client Factory Functions (Never Module-Scope Clients)

**What:** Each provider client is created inside a factory function called at run time with the user-provided key, not at module import time.

**Why:** Module-scope `new Anthropic()` executes during Vite HMR/import before any API key exists in state. Anthropic and OpenAI throw a runtime error when `dangerouslyAllowBrowser: true` is missing — but the bigger problem is that the key won't be available yet.

```typescript
// Source: verified against @anthropic-ai/sdk/src/client.ts, openai/src/client.ts
// src/lib/api.ts

function makeAnthropicClient(apiKey: string) {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
}

function makeOpenAIClient(apiKey: string) {
  return new OpenAI({ apiKey, dangerouslyAllowBrowser: true })
}

function makeGoogleClient(apiKey: string) {
  return new GoogleGenAI({ apiKey })
}
```

### Pattern 2: Single Dispatcher Function

All provider logic lives in one async function. The planner should create tasks that build this function, not three separate functions that live in isolation.

```typescript
// src/lib/api.ts
export async function callProvider(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKeys: ApiKeys,
): Promise<PanelResult> {
  const start = performance.now()
  try {
    // switch on panel.provider → call SDK → extract text + tokens
    const { text, inputTokens, outputTokens } = await dispatchToSDK(panel, systemPrompt, userMessage, apiKeys)
    const latencyMs = Math.round(performance.now() - start)
    return {
      panelId: panel.id, modelId: panel.modelId, provider: panel.provider,
      responseText: text, latencyMs, inputTokens, outputTokens,
      score: null, status: 'success', errorType: null, errorMessage: null,
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start)
    const { errorType, errorMessage } = classifyError(panel.provider, err)
    return {
      panelId: panel.id, modelId: panel.modelId, provider: panel.provider,
      responseText: '', latencyMs, inputTokens: 0, outputTokens: 0,
      score: null, status: 'error', errorType, errorMessage,
    }
  }
}
```

### Pattern 3: Promise.all Concurrent Dispatch

All N panels fire simultaneously. `Promise.all` is the right primitive — each call is independent and errors are caught inside `callProvider()`, so `Promise.all` itself never rejects.

```typescript
// App.tsx — onClick handler
const handleRun = async () => {
  dispatch({ type: 'RUN_START' })
  const results = await Promise.all(
    state.panels.map(panel =>
      callProvider(panel, state.systemPrompt, state.userMessage, state.apiKeys)
    )
  )
  dispatch({ type: 'RUN_COMPLETE', results, run: buildRun(state, results) })
}
```

### Pattern 4: Reducer-Driven Panel State

Per-panel loading state belongs in the reducer, not in component `useState`. This is necessary because:
- RunButton's `disabled` state derives from whether any panel is loading
- Loading state needs to be consistent across the render tree
- A future "cancel" feature would need reducer-controlled state anyway

**Recommended additions to `LabState`:**

```typescript
// Additions to useLabState.ts
export interface LabState {
  // ... existing fields ...
  panelResults: Record<string, PanelResult>  // keyed by panel.id
  isRunning: boolean
  runs: Run[]
}
```

**New action types:**
```typescript
| { type: 'RUN_START' }
| { type: 'RUN_COMPLETE'; results: PanelResult[]; run: Run }
```

`RUN_START` sets `isRunning: true` and clears `panelResults`. `RUN_COMPLETE` sets `isRunning: false`, populates `panelResults`, and prepends the `Run` to `runs`.

Note: The phase decision allows individual-panel intermediate loading states OR a single `isRunning` boolean. Given non-streaming responses and the goal to re-enable Run only when all panels settle, `isRunning: boolean` is the minimal correct solution. Individual panel spinners can derive from `isRunning && !panelResults[panel.id]`.

### Pattern 5: Typed Error Classifier

```typescript
// src/lib/api.ts
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { ApiError as GoogleApiError } from '@google/genai'
import type { PanelResult } from '../types'

type ErrorClassification = {
  errorType: PanelResult['errorType']
  errorMessage: string
}

function classifyError(provider: Provider, err: unknown): ErrorClassification {
  const msg = err instanceof Error ? err.message : String(err)

  if (provider === 'anthropic') {
    if (err instanceof Anthropic.AuthenticationError) return { errorType: 'auth', errorMessage: msg }
    if (err instanceof Anthropic.RateLimitError) return { errorType: 'rateLimit', errorMessage: msg }
    if (err instanceof Anthropic.APIConnectionError) return { errorType: 'network', errorMessage: msg }
    return { errorType: 'generic', errorMessage: msg }
  }

  if (provider === 'openai') {
    if (err instanceof OpenAI.AuthenticationError) return { errorType: 'auth', errorMessage: msg }
    if (err instanceof OpenAI.RateLimitError) return { errorType: 'rateLimit', errorMessage: msg }
    if (err instanceof OpenAI.APIConnectionError) return { errorType: 'network', errorMessage: msg }
    return { errorType: 'generic', errorMessage: msg }
  }

  if (provider === 'google') {
    // @google/genai exports ApiError with .status — no named sub-classes
    if (err instanceof GoogleApiError) {
      if (err.status === 401 || err.status === 403) return { errorType: 'auth', errorMessage: msg }
      if (err.status === 429) return { errorType: 'rateLimit', errorMessage: msg }
      return { errorType: 'generic', errorMessage: msg }
    }
    // Network errors (fetch failure) won't be ApiError instances
    if (err instanceof TypeError) return { errorType: 'network', errorMessage: msg }
    return { errorType: 'generic', errorMessage: msg }
  }

  return { errorType: 'generic', errorMessage: msg }
}
```

### Pattern 6: Panel Response UI

The `h-32` placeholder in `Panel.tsx` is replaced with a conditional section:

```typescript
// Panel.tsx additions — props to add
interface Props {
  // ... existing ...
  result?: PanelResult     // undefined = not yet run
  isLoading: boolean       // true when isRunning and no result yet
}
```

Three visual states per panel:
1. **Not run yet** — placeholder text (current state)
2. **Loading** — spinner with "Running..." label
3. **Complete (success)** — response text + latency chip + token counts
4. **Complete (error)** — error type badge + error message

### Anti-Patterns to Avoid

- **Module-scope SDK clients:** `const client = new Anthropic()` at top of file causes an immediate throw for Anthropic and OpenAI. Always construct in a function body.
- **Untyped catch blocks:** Generic `catch (err) { setError(err.message) }` loses the distinction between auth failures (user needs to fix their key) and rate limits (retry later) vs network errors. Build the classifier at integration time.
- **`Promise.allSettled` instead of `Promise.all`:** The errors are already caught inside `callProvider()`, which always resolves to a `PanelResult` with `status: 'error'`. Using `allSettled` would add an extra unwrapping step with no benefit.
- **Storing `undefined` in PanelResult:** `JSON.stringify` silently drops `undefined` values. The `Run` record is stored in session state (and eventually exported). All optional numeric fields (`inputTokens`, `outputTokens`) must default to `0`, and `score` must default to `null`, never `undefined`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Typed error classification (Anthropic) | Custom HTTP status checks | `instanceof Anthropic.AuthenticationError` etc. | SDK exports named classes; status codes alone miss network errors |
| Typed error classification (OpenAI) | Custom HTTP status checks | `instanceof OpenAI.AuthenticationError` etc. | Same SDK author pattern as Anthropic |
| Response text extraction (Anthropic) | Manual `content[0].text` | `message.content.filter(b => b.type === 'text').map(b => b.text).join('')` | Content array can have multiple text blocks or non-text blocks |
| Response text extraction (Google) | Manual `candidates[0].content.parts[0].text` | `response.text` getter | The SDK provides a computed getter that handles multi-part, multi-candidate normalization |
| Latency measurement | SDK timing callbacks | `performance.now()` before/after await | Simple and accurate for the wall-clock latency the user cares about |

**Key insight:** All three SDKs have already absorbed the complexity of content block normalization, error class hierarchy, and retry logic. The integration layer should be thin wrappers, not re-implementations.

---

## Common Pitfalls

### Pitfall 1: `dangerouslyAllowBrowser` Missing on Anthropic/OpenAI

**What goes wrong:** `Error: It looks like you're running in a browser-like environment...` thrown at the `new Anthropic()` or `new OpenAI()` call site, crashing before any API call is made.

**Why it happens:** Both SDKs detect `typeof window !== 'undefined'` and throw unless the flag is set.

**How to avoid:** Always set `dangerouslyAllowBrowser: true` in client construction. Never construct clients at module scope.

**Warning signs:** App crashes on first Run click with a TypeError, not an API error.

---

### Pitfall 2: Google SDK `max_tokens` vs `maxOutputTokens`

**What goes wrong:** The Google SDK uses `maxOutputTokens` (camelCase, inside `config`), not `max_tokens` (which is Anthropic/OpenAI's field name). Sending `max_tokens` to the Google SDK is silently ignored — the call succeeds but the model uses its default limit.

**How to avoid:** Verified from `@google/genai/dist/genai.d.ts`:
- Anthropic: `max_tokens: number` (required, snake_case, top-level)
- OpenAI: `max_tokens?: number` (optional, snake_case, top-level) — deprecated in v5; use `max_completion_tokens` for newer models. For gpt-4o and gpt-4o-mini, `max_tokens` still works.
- Google: `config.maxOutputTokens?: number` (optional, camelCase, nested in config)

---

### Pitfall 3: Anthropic `max_tokens` is Required

**What goes wrong:** Calling `client.messages.create()` without `max_tokens` throws a validation error. There is no default.

**How to avoid:** Always include `max_tokens`. Use a hardcoded generous default of `4096` for Phase 3. This resolves the "open question" in the phase spec — a configurable field is deferred to Phase 6 (temperature slider phase); use 4096 as a hardcoded constant for now.

---

### Pitfall 4: OpenAI `usage` is Optional

**What goes wrong:** `completion.usage?.prompt_tokens` is `undefined` if the call returns no usage (e.g., certain error conditions). Directly accessing `completion.usage.prompt_tokens` throws.

**How to avoid:** Always use optional chaining and a fallback: `completion.usage?.prompt_tokens ?? 0`.

---

### Pitfall 5: Google SDK `usageMetadata` Field Names Don't Match Intuition

**What goes wrong:** Expecting `inputTokens`/`outputTokens` on the Google response — but the actual field names are `promptTokenCount` and `candidatesTokenCount` (on `GenerateContentResponseUsageMetadata`).

**How to avoid:**
```typescript
const inputTokens = response.usageMetadata?.promptTokenCount ?? 0
const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0
```

---

### Pitfall 6: Google 503 Errors Look Like CORS Errors

**What goes wrong:** Intermittent 503 responses from `generativelanguage.googleapis.com` omit CORS headers, so the browser reports them as CORS policy violations rather than HTTP 503. The error message is misleading.

**Why it happens:** Google infrastructure issue — not a code problem. The SDK's web bundle is correctly configured for browser calls. The `@google/genai` SDK has no browser restriction; it has a dedicated `dist/web/index.mjs` bundle with no `dangerouslyAllowBrowser` check.

**How to avoid:** Cannot avoid entirely. The error classifier should catch `TypeError` (network/CORS) for Google and mark it as `errorType: 'network'`. Surface the error message in the panel UI so the user can retry.

---

### Pitfall 7: System Prompt in Different Places Per SDK

**What goes wrong:** Passing system prompt as a message with `role: 'system'` to Anthropic or Google (their pattern is different from OpenAI).

**How to avoid:**
- **Anthropic:** `system: systemPrompt` at the top level of `messages.create()` params — not in the messages array
- **OpenAI:** `messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userMessage }]` — in the messages array
- **Google:** `config.systemInstruction: systemPrompt` — nested in the config object

---

### Pitfall 8: RunButton Re-enable Race Condition

**What goes wrong:** `isRunning` is set to `false` before all UI updates from `RUN_COMPLETE` have propagated, briefly allowing a second Run click.

**How to avoid:** `isRunning` is set to `false` in the same `RUN_COMPLETE` dispatch that populates results. Since React batches state updates from a single dispatch, there is no race. Do not set `isRunning: false` in a separate dispatch.

---

## `max_tokens` Open Question — Resolution

The phase spec lists `max_tokens` exposure as an open question. Based on this research:

**Decision:** Hardcode `4096` for Phase 3. This is a generous but not extravagant default that works for all three providers. The `stop_reason` field is available on the Anthropic response (`message.stop_reason`) — surface it if `stop_reason === 'max_tokens'` as a visual indicator that the response was truncated. OpenAI and Google have equivalent fields (`finish_reason` and `finishReason` in candidate). This does not need to be a configurable field until Phase 6.

---

## CORS Status — Open Question Resolution

**Confirmed architecture:** Browser-direct calls are valid for all three providers.

| Provider | CORS Status | Evidence |
|----------|------------|---------|
| Anthropic | Confirmed — `anthropic-dangerous-direct-browser-access: true` header added in Aug 2024 | SDK ships `dangerouslyAllowBrowser` flag that enables CORS-permitted browser calls |
| OpenAI | Confirmed — OpenAI API sends CORS headers | `dangerouslyAllowBrowser: true` flag exists; SDK is widely used browser-direct |
| Google | Confirmed working, occasional 503s misreported as CORS | SDK ships dedicated web bundle; `generativelanguage.googleapis.com` does send CORS headers for `x-goog-api-key` auth; intermittent 503s are infrastructure, not CORS policy |

No proxy is needed. The architecture decision is valid.

---

## Code Examples

### Complete `callProvider()` Skeleton

```typescript
// src/lib/api.ts
// Source: verified against installed node_modules type definitions
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenAI, ApiError as GoogleApiError } from '@google/genai'
import type { PanelConfig, PanelResult, ApiKeys } from '../types'

const MAX_TOKENS = 4096

export async function callProvider(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKeys: ApiKeys,
): Promise<PanelResult> {
  const start = performance.now()
  try {
    let responseText = ''
    let inputTokens = 0
    let outputTokens = 0

    if (panel.provider === 'anthropic') {
      const client = new Anthropic({ apiKey: apiKeys.anthropic, dangerouslyAllowBrowser: true })
      const msg = await client.messages.create({
        model: panel.modelId,
        max_tokens: MAX_TOKENS,
        system: systemPrompt || undefined,
        messages: [{ role: 'user', content: userMessage }],
      })
      responseText = msg.content.filter(b => b.type === 'text').map(b => (b as any).text).join('')
      inputTokens = msg.usage.input_tokens
      outputTokens = msg.usage.output_tokens
    }

    else if (panel.provider === 'openai') {
      const client = new OpenAI({ apiKey: apiKeys.openai, dangerouslyAllowBrowser: true })
      const completion = await client.chat.completions.create({
        model: panel.modelId,
        max_tokens: MAX_TOKENS,
        messages: [
          ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
          { role: 'user', content: userMessage },
        ],
      })
      responseText = completion.choices[0].message.content ?? ''
      inputTokens = completion.usage?.prompt_tokens ?? 0
      outputTokens = completion.usage?.completion_tokens ?? 0
    }

    else if (panel.provider === 'google') {
      const ai = new GoogleGenAI({ apiKey: apiKeys.google })
      const response = await ai.models.generateContent({
        model: panel.modelId,
        contents: userMessage,
        config: {
          ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
          maxOutputTokens: MAX_TOKENS,
        },
      })
      responseText = response.text ?? ''
      inputTokens = response.usageMetadata?.promptTokenCount ?? 0
      outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0
    }

    return {
      panelId: panel.id, modelId: panel.modelId, provider: panel.provider,
      responseText, latencyMs: Math.round(performance.now() - start),
      inputTokens, outputTokens,
      score: null, status: 'success', errorType: null, errorMessage: null,
    }
  } catch (err) {
    return {
      panelId: panel.id, modelId: panel.modelId, provider: panel.provider,
      responseText: '', latencyMs: Math.round(performance.now() - start),
      inputTokens: 0, outputTokens: 0,
      score: null, status: 'error',
      ...classifyError(panel.provider, err),
    }
  }
}
```

### Reducer Changes Skeleton

```typescript
// Additions to useLabState.ts
export interface LabState {
  systemPrompt: string
  userMessage: string
  panels: PanelConfig[]
  apiKeys: ApiKeys
  panelResults: Record<string, PanelResult>  // keyed by panel.id, cleared on RUN_START
  isRunning: boolean
  runs: Run[]
}

// Additional action types:
| { type: 'RUN_START' }
| { type: 'RUN_COMPLETE'; results: PanelResult[]; run: Run }
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `@google/generative-ai` (deprecated) | `@google/genai` v2.x unified SDK | Already using correct SDK; old SDK has different API surface |
| gemini-1.5-pro / gemini-1.5-flash | gemini-2.5-pro / gemini-2.5-flash | Already in MODEL_CONFIGS; no 1.5 IDs in codebase |
| OpenAI SDK v4 | OpenAI SDK v5.3.0 installed | v5 has minor breaking changes but `chat.completions.create` API is stable |

**Note on OpenAI SDK v5:** The `max_tokens` parameter is deprecated in favor of `max_completion_tokens` for newer OpenAI models, but `max_tokens` still works for `gpt-4o` and `gpt-4o-mini`. Using `max_tokens` is safe for Phase 3.

---

## Open Questions

1. **Google CORS reliability at scale**
   - What we know: The SDK is browser-compatible; intermittent 503s cause spurious "CORS" error messages in the browser console
   - What's unclear: Whether this affects free-tier vs paid-tier consistently
   - Recommendation: Classify Google `TypeError` catches as `errorType: 'network'` with a hint in the error message; do not treat as blocking for Phase 3

2. **Empty system prompt handling**
   - What we know: Anthropic accepts `system: undefined` (optional field); OpenAI skips the system message if not included; Google `config.systemInstruction` is optional
   - What's unclear: Whether an empty string `""` causes issues vs omitting the field
   - Recommendation: Use `systemPrompt || undefined` for Anthropic/Google to avoid sending empty strings; for OpenAI, conditionally include the system message only when non-empty

---

## Sources

### Primary (HIGH confidence — verified against installed node_modules)
- `/Volumes/Ext/GenAI/PromptLab/node_modules/@anthropic-ai/sdk/error.d.ts` — error class hierarchy
- `/Volumes/Ext/GenAI/PromptLab/node_modules/@anthropic-ai/sdk/resources/messages/messages.d.ts` — Message type, Usage interface, MessageCreateParamsBase
- `/Volumes/Ext/GenAI/PromptLab/node_modules/openai/core/error.d.ts` — OpenAI error hierarchy
- `/Volumes/Ext/GenAI/PromptLab/node_modules/openai/resources/chat/completions/completions.d.ts` — ChatCompletion, CompletionUsage interfaces
- `/Volumes/Ext/GenAI/PromptLab/node_modules/openai/resources/completions.d.ts` — CompletionUsage interface
- `/Volumes/Ext/GenAI/PromptLab/node_modules/openai/src/client.ts` — dangerouslyAllowBrowser option
- `/Volumes/Ext/GenAI/PromptLab/node_modules/@google/genai/dist/genai.d.ts` — GenerateContentResponse, GenerateContentResponseUsageMetadata, GenerateContentConfig, ApiError
- `/Volumes/Ext/GenAI/PromptLab/node_modules/@google/genai/README.md` — constructor pattern, browser initialization

### Secondary (MEDIUM confidence)
- [DeepWiki: anthropic-sdk-typescript Error Handling](https://deepwiki.com/anthropics/anthropic-sdk-typescript/2.4-error-handling) — confirmed against installed type defs
- [DeepWiki: anthropic-sdk-typescript Messages API](https://deepwiki.com/anthropics/anthropic-sdk-typescript/3.2-messages-api) — confirmed against installed type defs
- [Simon Willison: Claude API CORS support](https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access/) — Anthropic CORS background

### Tertiary (LOW confidence — used for context only)
- [Google AI Developers Forum: 503 CORS errors](https://discuss.ai.google.dev/t/frequent-503-service-unavailable-cors-error-with-gemini-2-5-flash-api-in-frontend-js-paid-tier/141903) — confirms intermittent 503/CORS issue is infrastructure, not code

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages installed; versions read directly from package.json
- API surface (Anthropic/OpenAI): HIGH — type definitions read from installed node_modules
- API surface (Google): HIGH — type definitions read from installed node_modules
- Error class hierarchy: HIGH — .d.ts files read directly
- CORS status: MEDIUM — Anthropic/OpenAI confirmed; Google confirmed with caveat on intermittent 503s
- Architecture patterns: HIGH — derived directly from type definitions and existing codebase

**Research date:** 2026-05-13
**Valid until:** 2026-06-13 (30 days — SDK APIs are stable; Google infrastructure behavior may shift)
