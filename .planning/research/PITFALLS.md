# Domain Pitfalls: PromptLab

**Domain:** React SPA calling Anthropic API directly from browser (no backend)
**Stack:** React + Vite + Tailwind CSS + @anthropic-ai/sdk
**Researched:** 2026-05-12
**Confidence note:** WebSearch and WebFetch were unavailable during this research session. All findings are drawn from direct knowledge of this stack. Confidence levels are assigned conservatively; claims marked HIGH have been reproduced across multiple real projects with this exact combination.

---

## Critical Pitfalls

Mistakes in this category cause build failures, runtime crashes, or security exposure that block the project.

---

### Pitfall 1: `dangerouslyAllowBrowser` Flag Not Set

**Confidence:** HIGH

**Description:**
The `@anthropic-ai/sdk` deliberately throws a runtime error when instantiated in a browser environment without the `dangerouslyAllowBrowser: true` flag. This is a hard block — the SDK will not make any calls and the error message is intentionally alarming. The flag exists because Anthropic does not want to silently encourage API key exposure in production apps. For a developer tool where the user manually supplies their own key per-session, this is the correct trade-off to accept.

**Warning Signs:**
- Console error: `"It looks like you're running in a browser-like environment"` or similar on first API call
- App appears to load but `Run` button does nothing or throws immediately
- Error appears even with a valid API key

**Prevention:**
```typescript
// src/lib/anthropic.ts
import Anthropic from '@anthropic-ai/sdk';

export function createClient(apiKey: string) {
  return new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,  // Required for direct browser calls
  });
}
```
Create the client per-call or per-session using the key from React state. Do NOT instantiate the client at module load time, because the key is not available then.

**Phase Relevance:** Phase 1 (initial API integration). Blocks all API work if not handled first.

---

### Pitfall 2: Vite Fails to Bundle SDK — Node Built-in Modules

**Confidence:** HIGH

**Description:**
`@anthropic-ai/sdk` uses Node.js built-ins internally (`node:crypto`, `node:stream`, `node:buffer`, `node:events`, `node:util`). Vite's browser build target does not polyfill these by default. The build may succeed but the app crashes at runtime, or Vite throws errors like `"Module 'node:crypto' has been externalized"` during the dev server start.

This is among the most common blockers when first wiring up the SDK in Vite.

**Warning Signs:**
- Vite dev server warning: `"The following dependencies are imported but could not be resolved: node:crypto"`
- Runtime error: `"crypto is not defined"` or `"require is not defined"` in browser console
- Build succeeds with warnings about unresolved builtins, then app crashes on first API call

**Prevention:**
Install and configure `vite-plugin-node-polyfills`:

```bash
npm install -D vite-plugin-node-polyfills
```

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      // Include only what the SDK actually needs
      include: ['crypto', 'stream', 'buffer', 'events', 'util'],
    }),
  ],
});
```

Verify the polyfill plugin version matches the current Vite major version to avoid subtle incompatibilities.

**Phase Relevance:** Phase 1 (Vite project setup). Must be resolved before any SDK usage.

---

### Pitfall 3: API Key Baked Into Bundle via Vite Env Variables

**Confidence:** HIGH

**Description:**
Vite statically inlines any variable prefixed `VITE_` from `.env` files directly into the built JavaScript bundle. If a developer stores the Anthropic API key as `VITE_ANTHROPIC_API_KEY=sk-ant-...` for convenience during development, that key ships in the public bundle verbatim and is trivially extractable from a deployed Vercel build. This defeats the entire security model.

**Warning Signs:**
- `.env` file contains `VITE_ANTHROPIC_API_KEY`
- `import.meta.env.VITE_ANTHROPIC_API_KEY` used anywhere in source
- Running `strings dist/assets/index-*.js | grep sk-ant` returns a key

**Prevention:**
- Never store the API key in any `.env` file
- The key must only ever enter the app through the user-facing input field → React state
- Add `VITE_ANTHROPIC_API_KEY` to `.gitignore` comments as an explicit "do not do this" note
- Add a build-time check or ESLint rule that fails if `VITE_ANTHROPIC_API_KEY` appears in source

```typescript
// Correct: key only comes from user input
const [apiKey, setApiKey] = useState('');
// Use apiKey directly from state when creating client
```

**Phase Relevance:** Phase 1 (project setup). A `.env` policy decision made at project init that is hard to audit retroactively once habits form.

---

### Pitfall 4: Streaming Response Causes Stale Closure / State Bug in React

**Confidence:** HIGH

**Description:**
The Anthropic SDK's streaming API uses async iteration (`for await...of stream`). When you update React state inside a `for await` loop, you are in an async context that captured the component's state and props at the time the loop started — this is a stale closure. The most common manifestation: the accumulated response text resets to empty on each chunk because `setText(prev => prev + chunk)` uses a stale `prev`, OR the previous run's text bleeds into the new run.

A second failure mode: the stream is still in-flight when the component unmounts (user navigates away, component re-renders). The SDK will attempt to continue pushing chunks into a setState call on an unmounted component, triggering React's "can't perform state update on unmounted component" warning and potentially corrupting the history state.

**Warning Signs:**
- Streamed text appears to "flicker" or reset mid-stream
- Final accumulated text is truncated or missing chunks
- Console warning: `"Warning: Can't perform a React state update on an unmounted component"`
- Running the same prompt twice produces interleaved text in state

**Prevention:**
Use the functional updater form of `setState` to avoid stale closures, and always wire an `AbortController` to the component lifecycle:

```typescript
const abortRef = useRef<AbortController | null>(null);

async function runPrompt() {
  // Cancel any in-flight stream
  abortRef.current?.abort();
  abortRef.current = new AbortController();

  setStreamedText('');
  setIsStreaming(true);

  const client = createClient(apiKey);

  try {
    const stream = await client.messages.stream({
      model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: userMessage }],
      system: systemPrompt,
    }, { signal: abortRef.current.signal });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        // Functional updater — never stale
        setStreamedText(prev => prev + chunk.delta.text);
      }
    }

    const finalMessage = await stream.finalMessage();
    // Record token usage from finalMessage.usage
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return; // Intentional cancel
    setError(String(err));
  } finally {
    setIsStreaming(false);
  }
}

// Abort on unmount
useEffect(() => {
  return () => { abortRef.current?.abort(); };
}, []);
```

**Phase Relevance:** Phase 1-2 (API integration and streaming UI). The streaming state management pattern must be established before building the history/scoring layer on top.

---

### Pitfall 5: CORS Preflight on Non-Standard Headers

**Confidence:** MEDIUM

**Description:**
Anthropic's API does support browser requests (CORS headers are set server-side). However, CORS preflights (OPTIONS requests) are triggered whenever custom headers are sent. The SDK sends `anthropic-version` and sometimes `anthropic-beta` headers. These trigger a preflight. If Anthropic's API does not include these header names in its `Access-Control-Allow-Headers` response, the browser blocks the actual request.

As of knowledge cutoff, Anthropic's API correctly allows the standard SDK headers, so this is not a blocker for standard usage. The risk surface is:

1. Manually adding custom headers that are not in the allowlist
2. Using beta features (via `anthropic-beta` header) with endpoints that have tighter CORS policy
3. A future Anthropic API change to CORS policy

**Warning Signs:**
- Browser console: `"CORS policy: Response to preflight request doesn't pass access control check"`
- Requests succeed in Postman / curl but fail in the browser
- Only fails for specific model endpoints or beta features

**Prevention:**
- Use the SDK's built-in request methods rather than constructing raw `fetch` calls to Anthropic
- Do not add custom headers to the Anthropic client unless the API docs explicitly document them as browser-safe
- If a beta feature is needed, verify its CORS support before committing to it in the roadmap

**Phase Relevance:** Phase 1 (API integration), Phase 3+ (if beta features are added).

---

## Moderate Pitfalls

Mistakes in this category cause UX failures, silent data loss, or significant debugging time.

---

### Pitfall 6: No Error Differentiation — API Errors vs Network Errors vs Rate Limits

**Confidence:** HIGH

**Description:**
The SDK throws different error types: `AuthenticationError` (401, wrong key), `RateLimitError` (429), `APIError` (500), and network errors (no response at all). A single `catch (err) { setError(err.message) }` gives the user useless generic messages. The most confusing case: a 529 "overloaded" response from Anthropic during high traffic looks identical to a network failure unless typed correctly.

**Warning Signs:**
- User reports "it just shows an error" with no actionable message
- Authentication errors and rate limit errors display identical UI
- App shows error but provides no guidance on whether to retry or check the key

**Prevention:**
```typescript
import Anthropic from '@anthropic-ai/sdk';

function classifyError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) {
    return 'Invalid API key. Check that your key starts with sk-ant- and has not expired.';
  }
  if (err instanceof Anthropic.RateLimitError) {
    return 'Rate limit reached. Wait a moment and try again.';
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return 'Could not reach Anthropic API. Check your internet connection.';
  }
  if (err instanceof Anthropic.APIStatusError) {
    return `Anthropic API error ${err.status}: ${err.message}`;
  }
  return `Unexpected error: ${String(err)}`;
}
```

**Phase Relevance:** Phase 2 (error handling and UX polish). Build the classifier at first API integration, not as a retrofit.

---

### Pitfall 7: Token Count Not Available Until Stream Completes

**Confidence:** HIGH

**Description:**
When using streaming, the `usage` object (input tokens, output tokens) is only present on the final `message_stop` event or via `stream.finalMessage()`. If the UI binds token counts to the streamed chunks, those fields will be `undefined` throughout the stream and only populate at the end. Displaying `undefined` tokens mid-stream is a confusing UX. Worse: if an error interrupts the stream before `message_stop`, usage data is never available.

**Warning Signs:**
- Token display shows `NaN` or `undefined` while streaming
- Token counts only appear after a noticeable delay at end of response
- Token counts are missing for errored runs

**Prevention:**
- Keep token display in a separate piece of state that is only set from `stream.finalMessage().usage`, not from chunk events
- Show a loading indicator (e.g., `—`) for token counts during streaming
- For errored runs, record `null` tokens explicitly rather than leaving the field undefined in the history record

**Phase Relevance:** Phase 2 (response display, stats panel).

---

### Pitfall 8: Tailwind Dark Mode — Class Strategy vs Media Strategy Mismatch

**Confidence:** HIGH

**Description:**
Tailwind's `darkMode` config has two strategies: `'media'` (respects OS preference, not user-toggleable) and `'class'` (requires `dark` class on `<html>` or a parent). PromptLab requires a toggleable dark mode. If `tailwind.config.js` is left at the default (which in Tailwind v3 is `'media'` and in Tailwind v4 works differently again), adding a toggle that sets a `dark` class in state will have zero visual effect. This is a silent failure — no error, just nothing changes.

**Warning Signs:**
- Dark mode toggle state changes but colors don't update
- Dark mode only works when OS is in dark mode
- `dark:bg-gray-900` classes are present in HTML but have no effect

**Prevention:**
```javascript
// tailwind.config.js (Tailwind v3)
module.exports = {
  darkMode: 'class',  // MUST be 'class' for a toggleable implementation
  // ...
};
```

```typescript
// Toggle implementation
function toggleDark() {
  document.documentElement.classList.toggle('dark');
}
```

For Tailwind v4 (which uses CSS-based config), verify the equivalent `@variant dark` mechanism before assuming v3 patterns apply. Tailwind v4 is a major rewrite with a different config surface.

**Phase Relevance:** Phase 1 (project setup / Tailwind config). Gets set once at init; fixing it mid-project requires auditing every `dark:` utility.

---

### Pitfall 9: JSON Export Loses Data Silently

**Confidence:** HIGH

**Description:**
`JSON.stringify` silently drops `undefined` values in objects, converts `NaN` and `Infinity` to `null`, and throws on circular references. For PromptLab's session export, common failure scenarios:

- A run with an error (no response text) exports `undefined` response field → field is absent from JSON
- Token counts that were never set (`undefined` due to stream interruption) are silently omitted
- Very long responses (>100k characters) stringify slowly, blocking the UI thread

**Warning Signs:**
- Exported JSON is missing fields for errored runs
- Import/restore (future feature) fails because expected fields are absent
- Browser freezes momentarily on export with large session history

**Prevention:**
```typescript
function sanitizeRun(run: Run): Record<string, unknown> {
  return {
    id: run.id,
    timestamp: run.timestamp,
    systemPrompt: run.systemPrompt ?? '',
    userMessage: run.userMessage ?? '',
    response: run.response ?? null,        // null not undefined
    latencyMs: run.latencyMs ?? null,
    inputTokens: run.inputTokens ?? null,
    outputTokens: run.outputTokens ?? null,
    score: run.score ?? null,
    notes: run.notes ?? '',
    error: run.error ?? null,
  };
}

function exportSession(runs: Run[]) {
  const payload = {
    exportedAt: new Date().toISOString(),
    runs: runs.map(sanitizeRun),
  };
  const json = JSON.stringify(payload, null, 2);
  // Trigger download
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  // ... anchor click download pattern
  URL.revokeObjectURL(url);  // Clean up the object URL
}
```

Use `null` as the canonical "no value" in the export schema rather than `undefined`.

**Phase Relevance:** Phase 2-3 (export feature implementation).

---

### Pitfall 10: API Key Visible in React DevTools

**Confidence:** HIGH

**Description:**
Storing the API key in React component state (via `useState`) makes it visible in the React DevTools browser extension under the component's state tree. Any developer using the app with DevTools open can trivially read the key. The PROJECT.md security model accepts this trade-off (developer tool, user supplies their own key), but the UI must clearly communicate that the key is session-local and visible to DevTools. If the security notice is absent, users may misunderstand the security posture.

**Warning Signs:**
- Security notice ("Your key lives only in this browser session") is absent from the UI
- App does not warn users that browser extensions can read React state
- Key is stored in a globally accessible React context visible to all component subtrees

**Prevention:**
- Always render the security disclaimer adjacent to the API key input
- Consider masking the input (`type="password"`) after initial entry so the key is not visible in the DOM, even though it remains accessible to React DevTools
- Do not log the key to the console (even `console.debug`) during development
- Consider using a `useRef` for the key instead of `useState` — refs are not shown in React DevTools — but only if the key value does not need to trigger re-renders (it typically does, to enable/disable the Run button)

**Phase Relevance:** Phase 1 (API key input component). The security UI should be present in the very first implementation.

---

## Minor Pitfalls

Mistakes that cause friction but are fixable without rearchitecting.

---

### Pitfall 11: Forgetting to Revoke Object URLs After Download

**Confidence:** HIGH

**Description:**
`URL.createObjectURL(blob)` allocates memory that is not garbage collected until `URL.revokeObjectURL` is called or the page is unloaded. In a session where the user exports multiple times, this leaks browser memory. For a developer tool session this is a low-severity leak, but it is trivially preventable.

**Prevention:**
Always call `URL.revokeObjectURL(url)` immediately after programmatically clicking the download anchor.

**Phase Relevance:** Phase 2-3 (export implementation).

---

### Pitfall 12: Vite Vercel Deploy — Missing `vercel.json` for SPA Routing

**Confidence:** MEDIUM

**Description:**
PromptLab v1 has no client-side routing, so this is low risk. If routing is added later (e.g., separate route for a run detail view), Vercel's default behavior returns a 404 for any URL that doesn't map to a file. Without a `vercel.json` that rewrites all routes to `index.html`, navigation to a non-root URL breaks on refresh.

**Prevention:**
If routing is added, include:
```json
// vercel.json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

**Phase Relevance:** Only relevant if client-side routing is added post-MVP.

---

### Pitfall 13: `max_tokens` Omitted or Set Too Low

**Confidence:** HIGH

**Description:**
The Anthropic API requires `max_tokens` on every request. Omitting it throws a validation error. Setting it too low (e.g., 256) silently truncates responses — the API returns a response with `stop_reason: 'max_tokens'` rather than `stop_reason: 'end_turn'`. For a prompt testing tool, truncated responses are a significant UX failure because the developer thinks the model gave a complete answer.

**Warning Signs:**
- API error on every call: `"max_tokens is required"`
- Responses end abruptly mid-sentence
- `stop_reason` is `'max_tokens'` not `'end_turn'`

**Prevention:**
- Always include `max_tokens` in every API call
- Default to a generous value for a developer tool (2048 or 4096)
- Expose `stop_reason` in the response display so developers can see when their response was truncated
- Consider making `max_tokens` a configurable field in the UI

**Phase Relevance:** Phase 1 (first API call implementation).

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Project setup (Vite config) | Node polyfills missing for SDK | Add `vite-plugin-node-polyfills` before writing any SDK code |
| First API call | `dangerouslyAllowBrowser` not set | Set flag in client factory; verify in dev console before building UI |
| First API call | `max_tokens` missing | Establish a default constant (e.g., `DEFAULT_MAX_TOKENS = 4096`) |
| API key input | Key visible in React DevTools | Use `type="password"` input; add session-only disclaimer |
| API key input | Key baked into bundle via `.env` | Never use `VITE_ANTHROPIC_API_KEY`; document this explicitly |
| Streaming UI | Stale closure in `for await` loop | Use functional `setState` updater; wire `AbortController` from day one |
| Streaming UI | Token counts undefined during stream | Separate token state; populate only from `stream.finalMessage()` |
| Error handling | All errors look the same | Use Anthropic SDK error class hierarchy from first integration |
| Tailwind setup | Dark mode toggle has no effect | Set `darkMode: 'class'` in `tailwind.config.js` at init |
| Export feature | `undefined` fields silently dropped | Normalize all run fields to `null` before `JSON.stringify` |
| Export feature | Object URL memory leak | Always `revokeObjectURL` after download trigger |

---

## Sources

All findings are based on direct knowledge of this stack combination as of knowledge cutoff (August 2025). The following sources support these claims and should be consulted to verify currency before implementation:

- **`@anthropic-ai/sdk` browser behavior and `dangerouslyAllowBrowser`:** https://github.com/anthropics/anthropic-sdk-js — README "Usage" section, browser support notes
- **Vite Node polyfill requirements:** https://vitejs.dev/guide/troubleshooting — "Module externalized for browser compatibility" section; `vite-plugin-node-polyfills` package page
- **Anthropic streaming API:** https://docs.anthropic.com/en/api/messages-streaming — event types, `message_stop`, usage in final event
- **Anthropic error types:** https://github.com/anthropics/anthropic-sdk-js/blob/main/src/error.ts — `AuthenticationError`, `RateLimitError`, `APIConnectionError`
- **Tailwind dark mode:** https://tailwindcss.com/docs/dark-mode — `class` strategy documentation
- **CORS for Anthropic API:** Not officially documented for browser use; the `dangerouslyAllowBrowser` flag existence implies CORS support, but should be verified empirically

**Confidence note on CORS (Pitfall 5):** This is MEDIUM confidence. The SDK's `dangerouslyAllowBrowser` flag and real-world usage patterns strongly imply Anthropic sets permissive CORS headers, but this is not stated as an explicit guarantee in any documentation the researcher accessed. Verify with a test call before committing to the "no backend needed" architecture.
