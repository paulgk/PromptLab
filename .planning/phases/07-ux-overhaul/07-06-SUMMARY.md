---
phase: 07-ux-overhaul
plan: 06
status: complete
commits:
  - dfe7c47: feat(07-06): add expand button to Panel header
  - 597127e: feat(07-06): create PanelFocusOverlay component
  - f4e3238: feat(07-06): wire focus state into PanelGrid
---

## What was built

**SC9: Focused full-width panel view**

### src/components/PanelFocusOverlay.tsx (new, 80 lines)

Full-screen overlay (z-50) for reading one model's response without grid-width constraint:
- `fixed inset-0 z-50 bg-gray-950/90 backdrop-blur-sm` backdrop — sits above the HistoryDrawer (z-40)
- Backdrop `onClick={onClose}` + inner panel `onClick={e => e.stopPropagation()}` implements click-outside-to-close with no refs or libraries
- `useEffect` Escape key listener scoped to `onClose` dependency — no conflict with App.tsx `Ctrl+Enter` listener
- Header: provider badge (PROVIDER_BADGE), model label (MODEL_CONFIGS), latency/token chips, copy button, close button
- Response body: `whitespace-pre-wrap break-words` for long responses; `overflow-y-auto` on backdrop for very long outputs
- No model selector, no score buttons (resolved scope)

### src/components/Panel.tsx (modified)

- Added `onExpand?: () => void` to Props interface
- Added `Maximize2` to lucide-react imports
- Expand button placed after copy button inside the success chips div, double-gated: outer `result?.status === 'success'` AND inner `{onExpand && ...}`

### src/components/PanelGrid.tsx (modified)

- Added `PanelFocusOverlay` import
- `focusedPanelId: string | null` state (null = no overlay)
- `focusedResult` derived with `status === 'success'` guard — auto-closes if panel result is cleared during a run
- `onExpand={() => setFocusedPanelId(panel.id)}` passed to each Panel in the map
- Overlay mounted last inside root div (fixed positioning makes DOM order irrelevant to layout)

## Verification

- `npx tsc --noEmit`: passes
- `npm run build`: passes (✓ built in 1.26s)
- Expand button appears only on success panels when onExpand wired
- Escape and backdrop click close the overlay; inner click does not
- Overlay z-50 sits above HistoryDrawer z-40
