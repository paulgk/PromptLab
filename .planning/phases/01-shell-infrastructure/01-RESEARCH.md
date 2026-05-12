# Phase 1: Shell + Infrastructure - Research

**Researched:** 2026-05-12
**Domain:** Vite 8 + React 19 + TypeScript 6 + Tailwind v4 + Node polyfills for AI SDKs
**Confidence:** HIGH (all major decisions verified against official sources and npm registry)

---

## Summary

The prior decision to use React 18 + Vite 5 + TypeScript 5 + Tailwind CSS v3 is superseded by current ecosystem state. As of May 2026: Vite is at v8 (Rolldown-powered, March 2026), React is at v19, TypeScript is at v6, and Tailwind CSS v4 (released January 2025) has a first-party Vite plugin that replaces the PostCSS path entirely. The `tailwind.config.js` approach is obsolete in v4 — configuration now lives in CSS via `@import "tailwindcss"` and `@custom-variant` directives.

The three AI provider SDKs are installable and work in browser environments, but the polyfill situation differs by SDK: `@anthropic-ai/sdk` requires `node:crypto`/`node:stream` polyfills; `openai` uses web-standard fetch in modern versions with `dangerouslyAllowBrowser`; and `@google/genai` (the replacement for the now-deprecated `@google/generative-ai`) is built for browser-native use. `vite-plugin-node-polyfills` v0.26.0 explicitly added Vite 8 support, though it emits a deprecation warning about `optimizeDeps.esbuildOptions` — functional but noisy.

**Critical scope change:** The prior decision references `@google/generative-ai`, which reached end-of-life November 30, 2025. The correct package for new projects is `@google/genai` v2.1.0.

**Primary recommendation:** Scaffold with `npm create vite@latest -- --template react-ts` (produces Vite 8 + React 19 + TS 6), install `tailwindcss @tailwindcss/vite` (not PostCSS), configure dark mode with `@custom-variant dark (&:where(.dark, .dark *))` in CSS, and use `vite-plugin-node-polyfills@^0.26.0` to cover Anthropic SDK's node built-in requirements.

---

## Standard Stack

### Core

| Library | Current Version | Purpose | Why Standard |
|---------|----------------|---------|--------------|
| vite | 8.0.12 | Build tool + dev server | Template default; Rolldown-powered |
| @vitejs/plugin-react | 6.0.1 | React HMR + JSX | Ships alongside Vite 8; uses Oxc (no Babel) |
| react + react-dom | 19.2.6 | UI runtime | Default in `create-vite` template as of 2025 |
| typescript | ~6.0.3 | Type checking | Template default |
| tailwindcss | 4.3.0 | Utility CSS | v4 is stable since Jan 2025, zero-config |
| @tailwindcss/vite | 4.3.0 | Tailwind Vite integration | First-party plugin; replaces PostCSS path |

### AI Provider SDKs

| Library | Current Version | Purpose | Notes |
|---------|----------------|---------|-------|
| @anthropic-ai/sdk | 0.95.2 | Anthropic/Claude API | Needs `dangerouslyAllowBrowser: true` + node polyfills |
| openai | 6.37.0 | OpenAI API | Needs `dangerouslyAllowBrowser: true` |
| @google/genai | 2.1.0 | Google Gemini API | Browser-native; no polyfills needed |

### Supporting

| Library | Current Version | Purpose | When to Use |
|---------|----------------|---------|-------------|
| vite-plugin-node-polyfills | 0.26.0 | Polyfill `node:crypto`, `node:stream` etc. | Required for `@anthropic-ai/sdk` in browser |
| @tailwindcss/forms | 0.5.11 | Form style resets | Install separately; loaded via `@plugin` in CSS |
| @types/react | 19.2.14 | React type definitions | Required for TypeScript |
| @types/react-dom | 19.2.3 | React DOM types | Required for TypeScript |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @tailwindcss/vite | PostCSS setup (v3 approach) | PostCSS works but requires tailwind.config.js and is slower; v4 Vite plugin is the canonical path |
| @vitejs/plugin-react | @vitejs/plugin-react-swc | plugin-react now uses Oxc; swc plugin is no longer the performance choice |
| @google/genai | @google/generative-ai | generative-ai is EOL (Nov 2025); genai is the current SDK |

### Installation

```bash
# Scaffold
npm create vite@latest my-app -- --template react-ts
cd my-app

# Tailwind v4
npm install tailwindcss @tailwindcss/vite

# AI provider SDKs
npm install @anthropic-ai/sdk openai @google/genai

# Node polyfills for Anthropic SDK
npm install -D vite-plugin-node-polyfills

# Optional: form resets
npm install -D @tailwindcss/forms
```

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── components/        # React components (layout, panels, controls)
│   ├── layout/        # Shell: AppShell, Header, PanelGrid
│   └── panels/        # Individual response panels (Phase 2+)
├── providers/         # AI SDK client wrappers (Phase 2+)
├── hooks/             # React hooks (Phase 2+)
├── types/             # TypeScript interfaces
├── App.tsx            # Root component, applies dark class to <html>
├── main.tsx           # Entry point
└── index.css          # Tailwind import + custom variants + CSS variables
index.html             # dark class lives here initially
vite.config.ts         # Plugin config: react + tailwindcss + nodePolyfills
vercel.json            # SPA rewrite rule
```

### Pattern 1: Tailwind v4 CSS-First Configuration

**What:** All Tailwind configuration (dark mode, custom tokens, plugins) lives in CSS, not `tailwind.config.js`. There is no `tailwind.config.js` in v4.

**When to use:** Always for new v4 projects.

```css
/* src/index.css */
@import "tailwindcss";

/* Class-based dark mode — replaces darkMode: 'class' in tailwind.config.js */
@custom-variant dark (&:where(.dark, .dark *));

/* CSS custom properties for theming — available everywhere */
@layer base {
  :root {
    --color-bg: theme(colors.zinc.950);
    --color-surface: theme(colors.zinc.900);
    --color-border: theme(colors.zinc.800);
    --color-text: theme(colors.zinc.100);
  }
}

/* Optional: form plugin */
@plugin "@tailwindcss/forms";
```

**Verification test for dark mode (from success criteria):** Adding `@custom-variant dark (&:where(.dark, .dark *));` and placing the `dark` class on `<html>` is the v4 equivalent of `darkMode: 'class'`. Removing the `@custom-variant` line breaks dark utilities — this is the equivalent verification step.

### Pattern 2: Vite Config with All Three Plugins

**What:** Single `vite.config.ts` that registers `@vitejs/plugin-react`, `@tailwindcss/vite`, and `vite-plugin-node-polyfills`.

```typescript
// vite.config.ts
// Source: official Vite docs + tailwindcss.com/docs/installation + plugin README
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    nodePolyfills({
      // Covers @anthropic-ai/sdk requirements
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
      protocolImports: true,  // enables node:crypto, node:stream etc.
    }),
  ],
})
```

**Known issue:** `vite-plugin-node-polyfills` v0.26.0 emits a deprecation warning about `optimizeDeps.esbuildOptions` when used with Vite 8. The plugin added official Vite 8 support in v0.26.0 (March 2026) but the internal migration from esbuild to Rolldown options is not complete. The warning is cosmetic — builds succeed. Track issue #142 on the plugin's GitHub.

### Pattern 3: Dynamic N-Panel CSS Grid

**What:** The panel grid uses Tailwind's arbitrary value syntax for `grid-template-columns` with `auto-fill`. Tailwind v4 does NOT provide a built-in `grid-cols-auto-fit` utility — arbitrary values are required.

```tsx
// Dynamic grid: fills available columns, minimum 320px each
// Number of panels drives the count, auto-fill collapses gracefully
<div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
  {panels.map(panel => <PanelSkeleton key={panel.id} />)}
</div>
```

**Alternatively** — use Tailwind's CSS custom property shorthand with a runtime variable:

```tsx
// style prop overrides --min-col set via JS
<div
  className="grid grid-cols-(--panel-min-col) gap-4"
  style={{ '--panel-min-col': 'repeat(auto-fill,minmax(320px,1fr))' } as React.CSSProperties}
>
```

### Pattern 4: Dark Class on `<html>`

**What:** The dark theme is controlled by the `dark` class on `<html>` (not on `<body>`).

```tsx
// src/main.tsx — set at startup before first render
document.documentElement.classList.add('dark')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

This matches success criteria: "the dark theme is driven by a class on `<html>`."

### Pattern 5: Vercel SPA Rewrite

**What:** A `vercel.json` with a rewrite rule is required for client-side routing to work on Vercel. Without it, direct navigation to non-root paths returns 404.

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Source: Official Vercel docs for Vite SPAs — https://vercel.com/docs/frameworks/frontend/vite

**Note:** Phase 1 uses no client-side routing, so this is not strictly needed for the v1 shell. However, it should be committed at scaffold time to avoid a broken deployment when routing is added later.

### Anti-Patterns to Avoid

- **Creating `tailwind.config.js`:** v4 does not use this file. All config is CSS-first. Creating this file is a sign you're mixing v3 and v4 approaches.
- **Using `@tailwind base/components/utilities` directives:** v3 syntax. v4 uses `@import "tailwindcss"` only.
- **Using `darkMode: 'class'` or `darkMode: 'media'` anywhere:** These are v3-only config keys. In v4, dark mode variant is controlled by `@custom-variant` in CSS.
- **Importing `@google/generative-ai`:** This package is EOL (Nov 30, 2025). Use `@google/genai`.
- **Setting `resolve.alias` for Node built-ins manually:** `vite-plugin-node-polyfills` handles this. Don't duplicate with manual `resolve.alias` entries for `crypto`, `stream`, etc.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Node `crypto`/`stream` in browser | Custom Vite alias config | `vite-plugin-node-polyfills` | 40+ modules, handles `node:` protocol syntax, Buffer globals |
| Tailwind v4 integration | PostCSS config | `@tailwindcss/vite` plugin | Tighter HMR integration, faster builds, zero config |
| CSS-based dark mode | Custom media query CSS | `@custom-variant dark` directive | One line, correct selector specificity, toggle-compatible |
| Form style reset | Custom CSS baseline | `@tailwindcss/forms` plugin | Handles cross-browser form normalization correctly |

**Key insight:** The biggest trap is mixing v3 patterns (tailwind.config.js, @tailwind directives, PostCSS plugin) into a v4 project. v4 is a full rewrite with no backward-compatible config path.

---

## Common Pitfalls

### Pitfall 1: Using the Wrong Google SDK Package

**What goes wrong:** Importing `@google/generative-ai` works at build time but the package is no longer maintained and lacks current Gemini 2.x features.

**Why it happens:** The package name `@google/generative-ai` appears in many tutorials written before November 2025.

**How to avoid:** Use `@google/genai` (v2.1.0). The API surface is different. Do not install both.

**Warning signs:** npm warns about the deprecated package; `GoogleGenerativeAI` class is the old API, `GoogleGenAI` is the new one.

### Pitfall 2: Tailwind v4 + v3 Config Mixing

**What goes wrong:** The app compiles but Tailwind utilities produce no output, or only some utilities work.

**Why it happens:** Scaffolding with `create-vite` and then following a v3 tutorial — creating `tailwind.config.js`, adding PostCSS config, using `@tailwind` directives.

**How to avoid:** v4 setup is: `npm install tailwindcss @tailwindcss/vite`, add to `plugins` in `vite.config.ts`, add `@import "tailwindcss"` to CSS. Nothing else.

**Warning signs:** Tailwind classes have no effect; console shows no style output; running `npx tailwindcss` CLI directly.

### Pitfall 3: Dark Mode Not Working After v4 Migration

**What goes wrong:** Adding `dark` class to `<html>` has no effect on `dark:` utilities.

**Why it happens:** v4 defaults to `prefers-color-scheme` (OS preference). Class-based toggle requires explicit `@custom-variant dark (&:where(.dark, .dark *));` in CSS.

**How to avoid:** Add the `@custom-variant` line to `index.css` before writing any `dark:` utilities.

**Warning signs:** `dark:bg-zinc-900` does nothing regardless of `<html class="dark">`.

### Pitfall 4: `@anthropic-ai/sdk` Import Errors at Dev Server Start

**What goes wrong:** Browser console shows `Module "crypto" has been externalized for browser compatibility` or similar `node:` module errors.

**Why it happens:** Anthropic SDK uses `node:crypto` and `node:stream` internally, which Vite externalizes by default for browser targets.

**How to avoid:** `vite-plugin-node-polyfills` with `protocolImports: true` must be in the plugins array before the dev server starts.

**Warning signs:** `Uncaught ReferenceError: process is not defined`, or `Cannot read properties of undefined (reading 'from')` related to Buffer.

### Pitfall 5: vite-plugin-node-polyfills esbuildOptions Warning on Vite 8

**What goes wrong:** Every `vite build` prints a deprecation warning: `"esbuild" option was specified by "vite-plugin-node-polyfills" plugin. This option is deprecated, please use "oxc" instead.`

**Why it happens:** The plugin's internal implementation hasn't fully migrated to Rolldown/Oxc options. The warning was introduced in Vite 8.

**How to avoid:** The build still succeeds — this is a warning, not an error. Accept the warning for now. Monitor issue #142 on `davidmyersdev/vite-plugin-node-polyfills` for a fix.

**Warning signs:** Appears in CI logs; does not fail the build.

### Pitfall 6: Vite 8 Uses React 19 and TypeScript 6 by Default

**What goes wrong:** Planning documents refer to React 18 + TypeScript 5, but `create-vite` scaffolds React 19.2.6 + TypeScript 6.0.3 today.

**Why it happens:** The Vite template tracks latest stable releases.

**How to avoid:** Accept the newer versions — React 19 is production-stable (no breaking changes for basic hooks usage). TypeScript 6's key change is `erasableSyntaxOnly` in the default config (disallows `enum`, `namespace`, `module` syntax). This is fine for new code.

---

## Code Examples

Verified patterns from official sources:

### Complete vite.config.ts

```typescript
// Source: Official Tailwind v4 docs + vite-plugin-node-polyfills README
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    nodePolyfills({
      globals: { Buffer: true, global: true, process: true },
      protocolImports: true,
    }),
  ],
})
```

### Complete src/index.css

```css
/* Source: tailwindcss.com/docs/installation (v4) + tailwindcss.com/docs/dark-mode */
@import "tailwindcss";

/* Class-based dark mode (replaces darkMode: 'class' from v3) */
@custom-variant dark (&:where(.dark, .dark *));
```

### tsconfig.app.json (from create-vite react-ts template)

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "types": ["vite/client"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

**Note:** `erasableSyntaxOnly: true` (TypeScript 6 default) prohibits `enum`, `namespace`, and `module` declarations. Use `const` object patterns or `satisfies` instead of `enum`.

### Minimal AppShell with Dark Theme and Panel Grid Skeleton

```tsx
// src/App.tsx
function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 px-4 py-3">
        <h1 className="text-lg font-semibold">PromptLab</h1>
      </header>

      {/* Panel grid — N columns via auto-fill */}
      <main className="p-4">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
          {/* Placeholder panels — replaced in Phase 2 */}
          {[1, 2, 3].map(n => (
            <div
              key={n}
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 h-48"
            >
              <div className="h-4 w-24 rounded bg-zinc-800 animate-pulse" />
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
```

### vercel.json

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Polyfill Smoke Test (verifying all three SDKs import without error)

```typescript
// src/lib/provider-smoke-test.ts — delete after Phase 1 verification
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenAI } from '@google/genai'

// These imports completing without console errors means polyfills are working
export const _anthropicCheck = typeof Anthropic
export const _openaiCheck = typeof OpenAI
export const _googleCheck = typeof GoogleGenAI
```

---

## State of the Art

| Old Approach (Prior Decision) | Current Approach | Changed | Impact |
|-------------------------------|------------------|---------|--------|
| Vite 5 | Vite 8 (Rolldown) | March 2026 | Rollup config → rolldownOptions; esbuild → Oxc |
| React 18 | React 19.2 | Dec 2024 | Minor for simple hooks; `React.FC` deprecated |
| TypeScript 5 | TypeScript 6 | 2025 | `erasableSyntaxOnly` default; no `enum` by default |
| Tailwind v3 + PostCSS | Tailwind v4 + `@tailwindcss/vite` | Jan 2025 | No `tailwind.config.js`; CSS-first config |
| `darkMode: 'class'` in JS config | `@custom-variant dark` in CSS | Jan 2025 | Must change verification approach |
| `@google/generative-ai` | `@google/genai` | Nov 2025 (EOL) | Different class names; v2+ API surface |

**Deprecated/outdated:**
- `@google/generative-ai`: EOL November 30, 2025. Use `@google/genai`.
- `tailwind.config.js`: Does not apply to Tailwind v4.
- `@tailwind base; @tailwind components; @tailwind utilities`: v3 syntax. Use `@import "tailwindcss"`.
- `build.rollupOptions` in Vite config: Renamed to `build.rolldownOptions` in Vite 8 (old key still works via compat layer).

---

## Open Questions

### 1. vite-plugin-node-polyfills Vite 8 Warning

**What we know:** v0.26.0 adds Vite 8 support but still triggers `optimizeDeps.esbuildOptions` deprecation warning at build time (issue #142, opened Jan 2026). The warning does not fail the build.

**What's unclear:** Whether the open PRs (#152, #149) will be merged before Phase 1 is built.

**Recommendation:** Accept the warning. If it blocks CI, add a `--logLevel warn` suppression or pin the plugin. Do not switch to a manual polyfill approach — the alternative is fragile.

### 2. Does OpenAI SDK Still Need Node Polyfills?

**What we know:** Issue #951 in openai-node (July 2024) was closed. The trend is toward web-standard fetch. In modern OpenAI SDK versions the primary requirement is `dangerouslyAllowBrowser: true`, not node polyfills.

**What's unclear:** Whether specific features (streaming, file upload) still pull in Node built-ins. Since Phase 1 uses only import verification (not actual API calls), this won't surface in Phase 1.

**Recommendation:** Configure `nodePolyfills` broadly (covers everything) for Phase 1. Narrow in Phase 2 if bundle size becomes a concern.

### 3. React 19 Compatibility with Future Third-Party Libraries

**What we know:** React 19 is production-stable. Basic hooks (useState, useEffect, useCallback, useRef) are fully compatible. Third-party libraries (e.g., state management) may have issues.

**What's unclear:** Phase 1 uses no third-party UI or state libraries, so this does not affect Phase 1.

**Recommendation:** No action for Phase 1. Flag for Phase 2 when additional libraries are introduced.

---

## Sources

### Primary (HIGH confidence)

- npm registry (live queries) — current versions for all packages above
- `https://tailwindcss.com/blog/tailwindcss-v4` — v4 release date, Vite plugin, CSS-first config
- `https://tailwindcss.com/docs/dark-mode` — `@custom-variant` syntax for class-based dark mode
- `https://tailwindcss.com/docs/installation` — complete v4 + Vite setup steps
- `https://vite.dev/blog/announcing-vite8` — Vite 8 release (March 12, 2026), React plugin v6, Oxc
- `https://github.com/vitejs/vite/blob/main/packages/create-vite/template-react-ts/` — exact tsconfig.app.json from current template
- `https://github.com/vitejs/vite/blob/main/packages/create-vite/template-react-ts/vite.config.ts` — exact template vite.config.ts
- `https://vercel.com/docs/frameworks/frontend/vite` — SPA rewrite requirement for Vercel
- `https://github.com/davidmyersdev/vite-plugin-node-polyfills/releases` — v0.26.0 changelog confirming Vite 8 support
- `https://ai.google.dev/gemini-api/docs/libraries` — `@google/genai` is GA, `@google/generative-ai` deprecated

### Secondary (MEDIUM confidence)

- `https://github.com/google-gemini/deprecated-generative-ai-js` — EOL date confirmation (Nov 30, 2025)
- `https://discuss.ai.google.dev/t/confused-about-google-generative-ai-google-genai-and-all-hosted-repos/79022` — `@google/genai` is "Now and Future"
- `https://github.com/googleapis/js-genai` — `@google/genai` browser support confirmed

### Tertiary (LOW confidence — noted for awareness only)

- Issue #951 openai/openai-node: OpenAI SDK polyfill direction; exact current state of builds not independently verified

---

## Metadata

**Confidence breakdown:**
- Standard stack versions: HIGH — all verified via npm registry live queries
- Tailwind v4 setup: HIGH — verified against official tailwindcss.com documentation
- Vite 8 scaffold: HIGH — verified against vite.dev and live template files
- Google SDK deprecation: HIGH — confirmed by google-gemini/deprecated-generative-ai-js repo and Google's AI library docs
- vite-plugin-node-polyfills Vite 8 status: MEDIUM — v0.26.0 claims support; warning exists; not tested on this exact stack
- OpenAI SDK polyfill requirement: MEDIUM — direction is clear (less polyfill needed) but exact state for v6.37.0 not confirmed
- Architecture/grid patterns: HIGH — verified against Tailwind v4 official docs

**Research date:** 2026-05-12
**Valid until:** 2026-06-12 (fast-moving ecosystem; verify Vite and Tailwind patch versions before scaffolding)
