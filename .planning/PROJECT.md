# PromptLab

## What This Is

PromptLab is a React developer tool for testing and evaluating AI prompts against the Anthropic API. Developers paste in a system prompt and user message, pick a model, hit Run, and immediately see the response with latency and token stats alongside a structured evaluation score. All session state — API key, history, scores — lives in the browser only, with no backend.

## Core Value

A developer can iterate on a prompt, score each result, and export the session as JSON without touching a backend or leaving the browser.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] System prompt field + user message field as the primary input surface
- [ ] Model selector dropdown (Claude Sonnet 4.5, Claude Haiku 4.5)
- [ ] API key input stored in React state only, with "Your key lives only in this browser session" notice
- [ ] Run button that calls the Anthropic API and streams/returns a response
- [ ] Response display showing output text, latency (ms), and token counts (input/output)
- [ ] Prompt history panel showing all runs in the current session
- [ ] Structured evaluation per run: numeric score (1–5) + optional freeform notes
- [ ] Copy to clipboard and export full session as JSON
- [ ] Dark mode UI with clean developer aesthetic using Tailwind CSS
- [ ] Deploy-ready for Vercel (static build, no server required)

### Out of Scope

- LocalStorage persistence for history — keeping v1 fully ephemeral; deferred to v2
- OAuth or API key management — user supplies key manually each session
- Backend/server — all API calls made directly from the browser

## Context

- Working directory is `/Volumes/Ext/GenAI/PromptLab` — this is a greenfield React project
- Anthropic API is called directly from the browser (no proxy); CORS is handled by the Anthropic SDK which supports browser environments
- Target models for v1: `claude-sonnet-4-5` and `claude-haiku-4-5`
- Export format is JSON capturing the full session (prompts, responses, scores, notes, timestamps)

## Constraints

- **Tech stack**: React + Vite + Tailwind CSS — no backend, no database
- **API key**: Must never leave React state; no localStorage, no sessionStorage, no network calls other than directly to Anthropic
- **Deployment**: Must produce a static build deployable to Vercel with zero config

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Session-only history (no persistence) | Keeps v1 simple and ephemeral; localStorage deferred to v2 | — Pending |
| Structured scoring (1–5 + notes) over freeform-only | Enables run comparison; still lightweight | — Pending |
| Direct browser → Anthropic API calls | No backend needed; Anthropic SDK supports browser | — Pending |

---
*Last updated: 2026-05-12 after initialization*
