# Technology Stack: PromptLab

**Project:** PromptLab — React browser-based AI prompt testing tool
**Researched:** 2026-05-12
**Knowledge basis:** Training data to August 2025 + project context in PROJECT.md
**Note on versions:** npm registry was not queryable during research. Versions below are the latest known as of August 2025. Verify with `npm info <package> version` at scaffold time and pin to latest stable.

---

## Summary

PromptLab is a static React SPA that makes direct browser calls to the Anthropic API. The stack is deliberately minimal: no backend, no persistence layer, no global state library. The critical questions this research addresses:

1. **Does `@anthropic-ai/sdk` work from the browser?** Yes, with `dangerouslyAllowBrowser: true`. Anthropic serves CORS headers on `api.anthropic.com`. The flag is a developer acknowledgment that the API key is exposed in the browser environment, which is intentional for a personal/dev tool.
2. **Tailwind v3 or v4?** Use v3. Tailwind v4 entered alpha/beta in early 2025 and its Vite integration changed significantly. For a shipping project in 2025, v3 is the stable, production-proven choice with a mature Vite plugin and dark mode story.
3. **State management scope?** `useState` + `useReducer` in a single context. The app has one primary concern (a session's run history). Zustand/Jotai add indirection with no benefit at this scale.

---

## Core Stack

### Framework and Build

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React | 18.x | UI framework | Industry standard; concurrent mode handles streaming updates cleanly. React 19 exists but its ecosystem (tooling, guides) is less settled as of mid-2025. Stick with 18. |
| Vite | 5.x | Build tool + dev server | The standard for React SPAs in 2025. Fast HMR, native ESM, trivial Vercel deployment. `vite build` produces a `dist/` static bundle Vercel auto-detects. |
| TypeScript | 5.x | Type safety | Non-negotiable for a developer tool. Catches API response shape mismatches and stat type errors at compile time. |

**Confidence: HIGH** — React 18 + Vite 5 is the dominant greenfield combination as of my training cutoff. No uncertainty here.

---

### Anthropic API Integration

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@anthropic-ai/sdk` | 0.24.x–0.30.x | Anthropic API client | Official SDK. Ships browser-compatible ESM. Handles streaming, token counting, error shapes. |

**Browser support details:**

The SDK blocks browser use by default to prevent accidental API key exposure in production apps. To override:

```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: userSuppliedKey,
  dangerouslyAllowBrowser: true,
});
```

This is the correct pattern for PromptLab because:
- The API key is user-supplied at runtime (not bundled)
- The app is explicitly a personal developer tool, not a multi-user product
- Anthropic's API endpoint (`https://api.anthropic.com`) serves `Access-Control-Allow-Origin: *` headers, so browser fetch succeeds

**Streaming:** The SDK supports streaming via `client.messages.stream()`, which returns an async iterable. Use this for the Run button to display tokens progressively.

```typescript
const stream = await client.messages.stream({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: userMessage }],
  system: systemPrompt,
});

for await (const chunk of stream) {
  // update state with chunk.delta.text
}

const finalMessage = await stream.finalMessage();
// finalMessage.usage.input_tokens, output_tokens
// latency = Date.now() - startTime
```

**Token stats:** `finalMessage.usage` provides `input_tokens` and `output_tokens`. Latency is measured with `Date.now()` before/after.

**Confidence: MEDIUM-HIGH** — The `dangerouslyAllowBrowser` pattern was documented in SDK versions through my training cutoff. Anthropic does serve CORS headers (confirmed by the project's own PROJECT.md context and SDK README patterns). Exact version number should be verified at scaffold time (`npm info @anthropic-ai/sdk version`).

---

### Styling

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Tailwind CSS | 3.4.x | Utility-first styling | Decided. v3 is the correct choice — stable, mature Vite plugin (`@vitejs/plugin-react` + PostCSS config), excellent dark mode via `class` strategy. |
| `@tailwindcss/forms` | 0.5.x | Form element reset | Provides consistent cross-browser baseline for text inputs, selects, textareas. Saves significant custom CSS for PromptLab's input-heavy UI. |

**Tailwind v3 vs v4 decision:**

Tailwind v4 (alpha shipped ~early 2025) redesigns the configuration model — it moves config into CSS rather than `tailwind.config.js`, changes how dark mode is configured, and uses a new Oxide engine. As of mid-2025, v4's Vite integration story was still stabilizing. For a tool that needs to ship and work reliably:

- **Use v3.4.x** — stable, documented, every Stack Overflow answer and Tailwind tutorial targets it
- Dark mode with `darkMode: 'class'` in `tailwind.config.js` — toggle by adding/removing `dark` class on `<html>`
- v4 migration can happen in v2 of PromptLab if desired

**PostCSS config for v3:**
```javascript
// postcss.config.js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

**Confidence: HIGH** — Tailwind v3 stability and v4 instability as of 2025 is well-established. v3.4.x is the correct pinned minor series.

---

### State Management

| Approach | Verdict | Why |
|----------|---------|-----|
| `useState` + `useReducer` | USE THIS | Right-sized for the problem |
| React Context | Use for API key + session | Avoids prop drilling without library overhead |
| Zustand | Do not use | Overkill for single-session, no-persistence app |
| Jotai | Do not use | Atom model adds abstraction with no benefit here |
| Redux Toolkit | Do not use | Severe overkill; adds boilerplate and bundle size |

**State shape recommendation:**

```typescript
// Two pieces of global state via Context:
interface AppState {
  apiKey: string;          // User-entered, session only
  runs: Run[];             // Accumulated this session
}

interface Run {
  id: string;
  timestamp: number;
  systemPrompt: string;
  userMessage: string;
  model: string;
  response: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  score: number | null;    // 1–5
  notes: string;
}
```

`useReducer` handles run accumulation cleanly (ADD_RUN, UPDATE_SCORE, CLEAR_SESSION actions). `useState` for API key and any UI state. No library needed.

**Confidence: HIGH** — This is architectural judgment, not a library version question. The scope of the app does not justify a state management library.

---

### Deployment

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Vercel CLI | latest | Deploy static build | Zero-config for Vite projects |

**Vercel + Vite deployment:**

`vite build` outputs to `dist/`. Vercel auto-detects Vite projects and sets:
- Build command: `vite build` (or `npm run build`)
- Output directory: `dist`
- No serverless functions needed (direct browser API calls)

Add a `vercel.json` only if you need SPA routing rewrites (single route, no rewrites needed for PromptLab since there's one page):

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

For a single-page app with no client-side routing, even this is unnecessary.

**Environment variables:** Since the API key is user-supplied at runtime (not bundled), there are no `VITE_` env vars needed. This simplifies deployment — no Vercel dashboard configuration required.

**Confidence: HIGH** — Vercel's Vite auto-detection is stable and well-documented. This is a standard pattern.

---

## Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `lucide-react` | 0.x | Icon set | Clean SVG icons for copy button, run button, clear, etc. Smaller bundle than heroicons-react, tree-shakable |
| `clsx` | 2.x | Conditional class names | Composing Tailwind class strings conditionally. Lighter than `classnames`. |
| `tailwind-merge` | 2.x | Merge conflicting Tailwind classes | Use when building reusable components where class overrides matter |

**What you probably do NOT need:**
- A component library (shadcn/ui, Radix, MUI) — the UI is custom developer-aesthetic dark mode; a component library will fight Tailwind more than help
- A date library — `new Date().toISOString()` covers timestamps
- A charting library — latency/token stats are displayed as numbers, not charts in v1
- React Router — single-page app, no routing needed
- Axios — `@anthropic-ai/sdk` uses the Fetch API internally; no second HTTP client needed

---

## What to Avoid

| Technology | Why Avoid |
|------------|-----------|
| Next.js | Adds server-side complexity (SSR, API routes) that directly contradicts the "static only, no backend" requirement. Vercel + Next.js is not the same as Vercel + Vite static. |
| Tailwind v4 | Config model changed, Vite plugin integration was still stabilizing as of mid-2025. Creates unnecessary risk for a shipping project. |
| Zustand / Jotai / Redux | No persistence, one page, one user — a state management library adds indirection with no benefit. |
| `localStorage` / `sessionStorage` | Explicitly out of scope per PROJECT.md. API key must never persist beyond the React state lifecycle. |
| Backend proxy / Vercel Edge Functions | Defeats the "no backend" constraint. The Anthropic SDK handles browser CORS directly. A proxy would be needed if `dangerouslyAllowBrowser` did not exist, but it does. |
| React 19 | Newer but ecosystem tooling (eslint plugins, common libraries) targeting React 18 is more stable as of mid-2025. Upgrade path is clean if desired later. |
| `fetch()` directly instead of SDK | You lose SDK error handling, TypeScript types for the full response shape, and streaming helpers. The SDK wraps fetch cleanly. |

---

## Scaffold Command

At project init, run:

```bash
npm create vite@latest promptlab -- --template react-ts
cd promptlab
npm install @anthropic-ai/sdk tailwindcss @tailwindcss/forms postcss autoprefixer lucide-react clsx tailwind-merge
npm install -D @types/node
npx tailwindcss init -p
```

Then configure `tailwind.config.js`:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [require('@tailwindcss/forms')],
}
```

And add dark mode baseline to `index.html`:

```html
<html lang="en" class="dark">
```

---

## Confidence Notes

| Area | Confidence | Basis | Verify at scaffold |
|------|------------|-------|-------------------|
| React 18 + Vite 5 | HIGH | Dominant combination through training cutoff (Aug 2025) | Check for React 18 minor; Vite 6 may be stable by now |
| `@anthropic-ai/sdk` browser support | MEDIUM-HIGH | `dangerouslyAllowBrowser` pattern was in SDK as of ~0.20+; PROJECT.md confirms Anthropic serves CORS headers | Run `npm info @anthropic-ai/sdk version` and read current README |
| Tailwind v3 over v4 | HIGH | v4 was in beta/alpha through mid-2025 with known Vite integration churn | Check if v4 reached stable; if so, assess migration cost vs benefit |
| useState/useReducer over Zustand | HIGH | Architectural judgment based on stated scope; not version-dependent | N/A |
| Vercel static deployment | HIGH | Vercel's Vite support is mature and documented | Verify `dist` output dir default hasn't changed |
| `lucide-react`, `clsx`, `tailwind-merge` | MEDIUM | Stable libraries, versions known at training cutoff | Check for major version bumps |

---

## Open Questions for Implementation

1. **`@anthropic-ai/sdk` streaming in browsers:** Confirm that `client.messages.stream()` works with browser fetch (some streaming implementations require Node.js `EventEmitter`). The SDK ships separate browser/node entry points — verify the Vite bundle picks up the browser export.

2. **Tailwind v4 status:** If v4 reached stable release after August 2025, it may now be the recommended choice. The Vite plugin (`@tailwindcss/vite`) replaces the PostCSS approach. Evaluate if adopting v4 from the start avoids a later migration.

3. **Model IDs:** `claude-sonnet-4-5` and `claude-haiku-4-5` are specified in PROJECT.md. Verify these are the current canonical model IDs in the Anthropic API (model naming has historically changed between preview and GA).

---

## Sources

- Project context: `/Volumes/Ext/GenAI/PromptLab/.planning/PROJECT.md`
- `@anthropic-ai/sdk` browser support: Training knowledge of SDK README (versions 0.20+), confirmed by PROJECT.md note "CORS is handled by the Anthropic SDK which supports browser environments"
- Tailwind v3 vs v4: Training knowledge of Tailwind v4 beta timeline (announced/alpha 2024, beta 2025)
- Vite + Vercel: Training knowledge of Vercel's framework detection documentation
- All version numbers: Training data to August 2025 — **must be verified at scaffold time**
