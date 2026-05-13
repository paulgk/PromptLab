---
phase: 01-shell-infrastructure
plan: 01
subsystem: infra
tags: [react19, vite6, tailwindcss-v4, typescript, anthropic-sdk, openai-sdk, google-genai, node-polyfills]

# Dependency graph
requires: []
provides:
  - React 19 + Vite 6 + TypeScript 5.8.3 runnable project scaffold
  - Tailwind v4 with @custom-variant dark for class-driven dark mode
  - vite-plugin-node-polyfills configured so all 3 provider SDKs import cleanly
  - Dark-themed skeleton layout with 2-col panel grid and history sidebar
  - Core TypeScript types (Provider, ModelId, PanelConfig, PanelResult, Run, ApiKeys)
  - vercel.json SPA rewrite rule for production deploy
affects: [02-state-store, 03-api-integration, 04-panel-ui, 05-history, 06-polish]

# Tech tracking
tech-stack:
  added:
    - react@19.2.6
    - react-dom@19.2.6
    - vite@6.4.2
    - typescript@5.8.3
    - tailwindcss@4.1.5
    - "@tailwindcss/vite@4.1.5"
    - "@tailwindcss/forms@0.5.10"
    - "@anthropic-ai/sdk@0.41.0"
    - openai@5.3.0
    - "@google/genai@2.1.0"
    - vite-plugin-node-polyfills@0.26.0
    - lucide-react@0.511.0
    - clsx@2.1.1
    - tailwind-merge@3.3.0
  patterns:
    - Tailwind v4 @plugin directive (not @import) for plugin loading
    - nodePolyfills listed first in vite plugins array before react() and tailwindcss()
    - class="dark" on <html> + @custom-variant dark for DOM-class-driven dark mode

key-files:
  created:
    - package.json
    - package-lock.json
    - tsconfig.json
    - tsconfig.app.json
    - tsconfig.node.json
    - vite.config.ts
    - index.html
    - src/main.tsx
    - src/App.tsx
    - src/index.css
    - src/types/index.ts
    - src/vite-env.d.ts
    - vercel.json
    - eslint.config.js
    - .gitignore
  modified: []

key-decisions:
  - "vite-plugin-node-polyfills upgraded from 0.22.0 to 0.26.0: 0.22.0 declares peer vite ^2-5, incompatible with Vite 6.4.2 (resolved from ^6.3.4)"
  - "@import '@tailwindcss/forms' fails in Tailwind v4 Vite integration; correct syntax is @plugin '@tailwindcss/forms'"
  - "TypeScript 5.8.3 pinned exactly to avoid npm resolving to TS 6 beta"
  - "React 19.2.6 resolved (npm resolved ^19.1.0 to latest patch)"

patterns-established:
  - "Plugin order: nodePolyfills() must be first in vite.config.ts plugins array"
  - "Dark mode: class=dark on <html> element activates @custom-variant, which generates :where(.dark, .dark *) selectors in CSS"
  - "Tailwind v4 forms: use @plugin directive, not @import for @tailwindcss/forms"

# Metrics
duration: 5min
completed: 2026-05-13
---

# Phase 01 Plan 01: Shell Infrastructure Summary

**React 19 + Vite 6 + Tailwind v4 scaffold with all 3 provider SDKs importing cleanly via vite-plugin-node-polyfills, dark class-driven theme verified load-bearing, production build static and ready for Vercel SPA deploy.**

## Performance

- **Duration:** 5 minutes
- **Started:** 2026-05-13T01:34:29Z
- **Completed:** 2026-05-13T01:39:38Z
- **Tasks:** 3/3
- **Files modified:** 15 created, 0 modified

## Accomplishments

- Scaffolded Vite React-TS project manually in-place (directory was non-empty, no Vite CLI prompt)
- Installed all dependencies: React 19.2.6, Vite 6.4.2, Tailwind v4.1.5, all 3 provider SDKs
- Configured nodePolyfills (first in plugins) so Anthropic/OpenAI/Google SDKs load without node:crypto or __require errors
- Rendered dark-themed skeleton: header + 2-col panel grid placeholder + history sidebar
- Defined all 6 core types in src/types/index.ts for Phase 2+ consumption
- Verified dark mode is load-bearing: 0 dark CSS rules without @custom-variant, 2 with it
- Clean TypeScript compilation, clean production build (196KB JS), HTTP 200 on both dev and preview

## Phase 1 Success Criteria Confirmation

| Criterion | Status |
|-----------|--------|
| `npm run dev` opens dark skeleton, zero console errors | PASS |
| All 3 provider SDKs import without node:crypto/node:stream errors | PASS |
| Removing @custom-variant visibly breaks dark:* utilities (0 rules) | PASS |
| `npm run build` produces static bundle in dist/ | PASS |
| `npm run preview` serves built bundle identically to dev | PASS |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] vite-plugin-node-polyfills version incompatible with Vite 6**

- **Found during:** Task 1
- **Issue:** Plan specified vite-plugin-node-polyfills@0.22.0 which declares peer `vite: "^2.0.0 || ^3.0.0 || ^4.0.0 || ^5.0.0"` — Vite 6.4.2 is excluded, npm refused to install
- **Fix:** Used vite-plugin-node-polyfills@0.26.0 which adds `|| ^6.0.0 || ^7.0.0 || ^8.0.0` to the peer range
- **Impact:** Functionally identical; the plugin API and options are unchanged

**2. [Rule 1 - Bug] @import "@tailwindcss/forms" fails with Tailwind v4 Vite plugin**

- **Found during:** Task 3
- **Issue:** `@import "@tailwindcss/forms"` in index.css caused build error: `Can't resolve '@tailwindcss/forms'`
- **Fix:** Replaced with `@plugin "@tailwindcss/forms"` — the correct Tailwind v4 directive for plugins
- **Files modified:** src/index.css

## Stack Versions Actually Installed

| Package | Requested | Installed |
|---------|-----------|-----------|
| react | ^19.1.0 | 19.2.6 |
| vite | ^6.3.4 | 6.4.2 |
| tailwindcss | 4.1.5 | 4.1.5 |
| typescript | 5.8.3 | 5.8.3 |
| @anthropic-ai/sdk | 0.41.0 | 0.41.0 |
| openai | 5.3.0 | 5.3.0 |
| @google/genai | 2.1.0 | 2.1.0 |
| vite-plugin-node-polyfills | 0.22.0 (plan) | 0.26.0 (Vite 6 compat) |

## Key Files for Phase 2

- **`src/App.tsx`** — Phase 2 will replace skeleton placeholders with actual state-connected components
- **`src/types/index.ts`** — All 6 core types ready; Phase 2 will import Provider, ModelId, PanelConfig, Run, ApiKeys
- **`vite.config.ts`** — nodePolyfills already in place; no changes needed for API integration phases

## Tech Available for Downstream Phases

- **React 19** with concurrent features, useOptimistic, use()
- **Vite 6** with HMR, fast builds
- **Tailwind v4.1.5** with @plugin forms, full dark:* utilities via @custom-variant
- **@anthropic-ai/sdk@0.41.0** — ready for Phase 3 (set dangerouslyAllowBrowser: true at call site)
- **openai@5.3.0** — ready for Phase 3
- **@google/genai@2.1.0** — ready for Phase 3 (replaces deprecated @google/generative-ai)
- **lucide-react@0.511.0** — icons for panel UI
- **clsx@2.1.1 + tailwind-merge@3.3.0** — conditional class utilities
