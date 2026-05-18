# Requirements: PromptLab

**Defined:** 2026-05-12
**Core Value:** A developer can run the same prompt against any number of LLMs simultaneously, score each response independently, and export the full comparison session as JSON — entirely in the browser.

## v1 Requirements

### Configuration & Inputs

- [x] **CONF-01**: User can enter a system prompt in a resizable textarea (shared across all panels)
- [x] **CONF-02**: User can enter a user message in a resizable textarea (shared across all panels)
- [x] **CONF-03**: Each panel has an independent model selector spanning Anthropic (Claude Sonnet 4.5, Claude Haiku 4.5), OpenAI (GPT-4o, GPT-4o mini), and Google (Gemini 2.5 Pro, Gemini 2.5 Flash); the app starts with 2 panels
- [x] **CONF-04**: User can adjust temperature via a slider (0.0–1.0, applied to all panels)
- [x] **CONF-05**: User can enter API keys for each provider (Anthropic, OpenAI, Google) in separate fields; each key is stored in React state only with a "Your key lives only in this browser session" notice; only the keys for providers in use are required
- [x] **CONF-06**: User can add additional model panels at any time; user can remove any panel as long as at least one panel remains; layout adapts in a responsive grid that auto-wraps as panels are added

### Execution

- [x] **EXEC-01**: User can click Run to send the current system prompt, user message, and temperature to all active panels simultaneously
- [x] **EXEC-02**: User can press Cmd+Enter (Mac) / Ctrl+Enter (Windows) as a keyboard shortcut for Run
- [x] **EXEC-03**: User can click a Clear button to reset all input fields and start fresh
- [x] **EXEC-04**: Each panel shows a loading indicator independently while its API call is in flight; Run is disabled until all active panels have settled

### Response

- [x] **RESP-01**: Each panel displays its response text after its API call completes
- [x] **RESP-02**: Each panel displays latency in milliseconds
- [x] **RESP-03**: Each panel displays input and output token counts
- [x] **RESP-04**: Each panel displays typed error messages if its API call fails: authentication failure, rate limit exceeded, network error, and generic API error are each distinct

### History

- [x] **HIST-01**: A history panel shows all comparison runs from the current session in reverse-chronological order
- [x] **HIST-02**: Each history item shows all models used in that run, the timestamp, per-panel scores (if set), and a truncated preview of the user message
- [x] **HIST-03**: User can expand a history item to see full inputs and all panel responses captured at run time — not current editor state
- [x] **HIST-04**: History is session-only — cleared when the page is refreshed

### Evaluation

- [x] **EVAL-01**: User can assign an independent numeric score (1–5) to each panel's response after the run completes
- [x] **EVAL-02**: User can add optional freeform notes per run (shared across all panels)

### Export

- [x] **EXPO-01**: User can copy the response text from any panel to the clipboard with one click
- [x] **EXPO-02**: User can export the full session as a JSON file; each run captures shared inputs, all panel results (model, response, latency, token counts, score), and notes; null scores are serialized explicitly

### Interface

- [x] **UI-01**: The app uses a dark theme by default with a clean developer aesthetic built with Tailwind CSS
- [x] **UI-02**: The app builds as a static Vite bundle and deploys to Vercel without any server-side configuration

## v2 Requirements

### Persistence

- **PERS-01**: History persists across browser sessions (localStorage)
- **PERS-02**: Drafts (system prompt + user message) auto-save so a refresh doesn't lose work

### Rendering

- **REND-01**: Response text renders markdown (bold, code blocks, lists) instead of raw text

### Additional Providers

- **PROV-01**: Support for Groq models in the provider/model dropdown
- **PROV-02**: Support for additional providers (Mistral, xAI, etc.)

### Prompt Library

- **LIB-01**: User can save a prompt configuration (system prompt + user message + panel models + temperature) as a named template
- **LIB-02**: User can load a saved template into the editor

## Out of Scope

| Feature | Reason |
|---------|--------|
| Backend / proxy server | All three provider SDKs support browser calls directly |
| User accounts / auth | Frictionless, zero-signup is a core differentiator |
| Providers beyond Anthropic, OpenAI, Google | Deferred to v2; three providers covers the major LLMs |
| API key stored in localStorage / env | Security boundary: keys must be session-only |
| CI/CD prompt testing integration | Out of scope for a browser-based interactive tool |
| Streaming responses | Non-streaming simpler for v1; stale-closure complexity not worth it yet |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| CONF-01 | 2 | Pending |
| CONF-02 | 2 | Pending |
| CONF-03 | 2 | Pending |
| CONF-04 | 6 | Complete |
| CONF-05 | 2 | Pending |
| CONF-06 | 2 | Pending |
| EXEC-01 | 3 | Complete |
| EXEC-02 | 6 | Complete |
| EXEC-03 | 6 | Complete |
| EXEC-04 | 3 | Complete |
| RESP-01 | 3 | Complete |
| RESP-02 | 3 | Complete |
| RESP-03 | 3 | Complete |
| RESP-04 | 3 | Complete |
| HIST-01 | 4 | Complete |
| HIST-02 | 4 | Complete |
| HIST-03 | 4 | Complete |
| HIST-04 | 4 | Complete |
| EVAL-01 | 5 | Pending |
| EVAL-02 | 5 | Pending |
| EXPO-01 | 5 | Pending |
| EXPO-02 | 5 | Pending |
| UI-01 | 1 | Complete |
| UI-02 | 1 | Complete |

**Coverage:**
- v1 requirements: 24 total
- Mapped to phases: 24
- Unmapped: 0

---
*Requirements defined: 2026-05-12*
*Last updated: 2026-05-12 — N-panel dynamic comparison (starts 2, add/remove, responsive grid); traceability populated from ROADMAP.md rebuild*
