# PromptLab

## What This Is

PromptLab is a React developer tool for testing and comparing AI prompts across multiple LLM providers. Developers enter a system prompt and user message, select a model for each of two panels, hit Run, and immediately see both responses side by side with latency and token stats. Each response can be scored independently. All session state — API keys, history, scores — lives in the browser only, with no backend.

## Core Value

A developer can run the same prompt against two different LLMs side by side, score each response, and export the comparison session as JSON — entirely in the browser.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] System prompt field + user message field as the shared input surface for both panels
- [ ] Two independent model selectors (Panel A / Panel B), each spanning Anthropic, OpenAI, and Google models
- [ ] One API key input per provider (Anthropic, OpenAI, Google); session-only, never persisted
- [ ] Run button sends the same prompt to both selected models simultaneously
- [ ] Two response panels side by side, each showing output text, latency (ms), and token counts
- [ ] Typed error display per panel (auth failure, rate limit, network error, generic)
- [ ] Prompt history panel showing all comparison runs in the current session
- [ ] Independent score (1–5) per response panel; freeform notes per run pair
- [ ] Copy either response to clipboard; export full session as JSON
- [ ] Dark mode UI with clean developer aesthetic using Tailwind CSS
- [ ] Deploy-ready for Vercel (static build, no server required)

### Out of Scope

- LocalStorage persistence for history — keeping v1 fully ephemeral; deferred to v2
- OAuth or API key management — user supplies keys manually each session
- Backend/server — all API calls made directly from the browser
- Providers beyond Anthropic, OpenAI, Google — deferred to v2

## Context

- Working directory is `/Volumes/Ext/GenAI/PromptLab` — this is a greenfield React project
- Three provider SDKs called directly from the browser (no proxy): `@anthropic-ai/sdk`, `openai`, `@google/generative-ai`
- v1 models: Anthropic (claude-sonnet-4-5, claude-haiku-4-5), OpenAI (gpt-4o, gpt-4o-mini), Google (gemini-1.5-pro, gemini-1.5-flash)
- Side-by-side comparison is the core UI: shared inputs at top, two response panels below, history panel alongside
- Export format is JSON capturing the full session (paired runs with both responses, scores, notes, timestamps)

## Constraints

- **Tech stack**: React + Vite + Tailwind CSS — no backend, no database
- **API keys**: Must never leave React state; one key per provider (Anthropic, OpenAI, Google); no localStorage, no sessionStorage
- **Deployment**: Must produce a static build deployable to Vercel with zero config

## Key Decisions

| Decision | Rationale | Outcome |
| --- | --- | --- |
| Session-only history (no persistence) | Keeps v1 fully ephemeral; localStorage deferred to v2 | — Pending |
| Structured scoring (1–5 + notes) over freeform-only | Enables run comparison; still lightweight | — Pending |
| Direct browser → provider API calls (no proxy) | Each provider SDK supports browser calls; no backend needed | — Pending |
| Side-by-side comparison as core UI (not single-run) | User explicitly changed scope from single-panel to two-panel comparison | — Pending |
| Three providers in v1 (Anthropic, OpenAI, Google) | Covers the major LLMs without over-indexing on one vendor | — Pending |

---
*Last updated: 2026-05-12 after scope change — multi-provider side-by-side comparison replaces Anthropic-only single-run design*
