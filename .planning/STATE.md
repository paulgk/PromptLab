# State: PromptLab

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-12)

**Core value:** A developer can iterate on a prompt, score each result, and export the session as JSON without touching a backend or leaving the browser.
**Current focus:** Phase 1 — Shell + Infrastructure

## Current Phase

Phase: 1
Status: Not started
Plan: None yet

## Phase History

(none)

## Performance Metrics

- Phases completed: 0 / 6
- Requirements delivered: 0 / 23
- Plans executed: 0

## Accumulated Context

### Key Decisions

| Decision | Rationale |
|----------|-----------|
| Session-only state | No localStorage in v1; ephemeral by design |
| Direct browser → Anthropic API | No backend; SDK supports `dangerouslyAllowBrowser: true` |
| Non-streaming responses | Simpler for v1; avoids stale closure complexity |
| Tailwind CSS v3 with PostCSS | v4 Vite integration was unstable; use `tailwind.config.js` approach |
| `darkMode: 'class'` in tailwind config | Required for manual toggle; `'media'` strategy ignores DOM class |
| `vite-plugin-node-polyfills` at scaffold | SDK uses `node:crypto`, `node:stream`; must be configured before any SDK code |

### Critical Pitfalls (from research)

1. `vite-plugin-node-polyfills` must be installed at project init — SDK crashes at first API call without it
2. `dangerouslyAllowBrowser: true` must be set on SDK client instantiation — hard runtime error otherwise
3. API key must never appear in `.env` / `VITE_` prefix — Vite inlines these into the public bundle
4. `darkMode: 'class'` must be set in `tailwind.config.js` — `'media'` default defeats manual toggle

### Open Questions

1. Tailwind v4 GA status — verify before scaffolding (may supersede PostCSS approach)
2. Canonical model IDs — verify `claude-sonnet-4-5` and `claude-haiku-4-5` are current GA identifiers
3. `max_tokens` exposure — decide at Phase 3: configurable field or hardcoded 4096 with `stop_reason` indicator
4. CORS confirmation — empirically true but not formally documented; verify with a test call before finalizing no-backend architecture

### Todos

(none yet)

### Blockers

(none)

## Session Continuity

Last agent: gsd-roadmapper
Last action: Created ROADMAP.md, STATE.md, updated REQUIREMENTS.md traceability
Next action: Run `/gsd:plan-phase 1` to plan Phase 1 — Shell + Infrastructure
