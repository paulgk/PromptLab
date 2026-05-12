# Requirements: PromptLab

**Defined:** 2026-05-12
**Core Value:** A developer can iterate on a prompt, score each result, and export the session as JSON without touching a backend or leaving the browser.

## v1 Requirements

### Configuration & Inputs

- [ ] **CONF-01**: User can enter a system prompt in a resizable textarea
- [ ] **CONF-02**: User can enter a user message in a resizable textarea
- [ ] **CONF-03**: User can select a model from a dropdown (Claude Sonnet 4.5, Claude Haiku 4.5)
- [ ] **CONF-04**: User can adjust temperature via a slider (0.0–1.0)
- [ ] **CONF-05**: User can enter their Anthropic API key into an input field that displays a "Your key lives only in this browser session" notice; the key is stored in React state only and never persisted

### Execution

- [ ] **EXEC-01**: User can click Run to trigger an Anthropic API call with the current system prompt, user message, model, and temperature
- [ ] **EXEC-02**: User can press Cmd+Enter (Mac) / Ctrl+Enter (Windows) as a keyboard shortcut for Run
- [ ] **EXEC-03**: User can click a Clear button to reset all input fields and start fresh
- [ ] **EXEC-04**: A loading indicator is shown while an API call is in flight; the Run button is disabled during this time

### Response

- [ ] **RESP-01**: Response text is displayed after a successful API call
- [ ] **RESP-02**: Latency in milliseconds is displayed per run
- [ ] **RESP-03**: Input token count and output token count are displayed per run
- [ ] **RESP-04**: API errors are displayed with distinct, actionable messages by type: authentication failure, rate limit exceeded, network error, and generic API error

### History

- [ ] **HIST-01**: A history panel shows all runs from the current session in reverse-chronological order
- [ ] **HIST-02**: Each history item shows the model, timestamp, score (if set), and a truncated preview of the user message
- [ ] **HIST-03**: User can expand a history item to see full inputs and response
- [ ] **HIST-04**: History is session-only — cleared when the page is refreshed

### Evaluation

- [ ] **EVAL-01**: User can assign a numeric score (1–5) to any run after it completes
- [ ] **EVAL-02**: User can add optional freeform notes to any run after it completes

### Export

- [ ] **EXPO-01**: User can copy the response text of any run to the clipboard with one click
- [ ] **EXPO-02**: User can export the full session as a JSON file containing all runs with their inputs, outputs, latency, token counts, scores, and notes

### Interface

- [ ] **UI-01**: The app uses a dark theme by default with a clean developer aesthetic built with Tailwind CSS
- [ ] **UI-02**: The app builds as a static Vite bundle and deploys to Vercel without any server-side configuration

## v2 Requirements

### Persistence

- **PERS-01**: History persists across browser sessions (localStorage)
- **PERS-02**: Drafts (system prompt + user message) auto-save so a refresh doesn't lose work

### Rendering

- **REND-01**: Response text renders markdown (bold, code blocks, lists) instead of raw text

### Comparison

- **COMP-01**: User can run two prompt variants side-by-side against the same model
- **COMP-02**: User can run the same prompt against two different models simultaneously

### Prompt Library

- **LIB-01**: User can save a prompt configuration (system prompt + user message + model + temperature) as a named template
- **LIB-02**: User can load a saved template into the editor

## Out of Scope

| Feature | Reason |
|---------|--------|
| Backend / proxy server | No backend needed; Anthropic SDK supports browser calls directly |
| User accounts / auth | Frictionless, zero-signup is a core differentiator |
| Multi-provider support (OpenAI, Gemini) | Would hollow out Anthropic-native value; roughly triples implementation surface |
| API key stored in localStorage / env | Security boundary: key must be session-only per PROJECT.md |
| CI/CD prompt testing integration | Out of scope for a browser-based interactive tool |
| Streaming responses | Non-streaming is simpler for v1; adds stale-closure complexity without meaningful UX gain at typical response lengths |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| UI-01 | Phase 1 | Pending |
| UI-02 | Phase 1 | Pending |
| CONF-01 | Phase 2 | Pending |
| CONF-02 | Phase 2 | Pending |
| CONF-03 | Phase 2 | Pending |
| CONF-05 | Phase 2 | Pending |
| EXEC-01 | Phase 3 | Pending |
| EXEC-04 | Phase 3 | Pending |
| RESP-01 | Phase 3 | Pending |
| RESP-02 | Phase 3 | Pending |
| RESP-03 | Phase 3 | Pending |
| RESP-04 | Phase 3 | Pending |
| HIST-01 | Phase 4 | Pending |
| HIST-02 | Phase 4 | Pending |
| HIST-03 | Phase 4 | Pending |
| HIST-04 | Phase 4 | Pending |
| EVAL-01 | Phase 5 | Pending |
| EVAL-02 | Phase 5 | Pending |
| EXPO-01 | Phase 5 | Pending |
| EXPO-02 | Phase 5 | Pending |
| CONF-04 | Phase 6 | Pending |
| EXEC-02 | Phase 6 | Pending |
| EXEC-03 | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 23 total
- Mapped to phases: 23
- Unmapped: 0

---
*Requirements defined: 2026-05-12*
*Last updated: 2026-05-12 after roadmap creation*
