import { useCallback, useEffect } from 'react'
import { useLabState } from './hooks/useLabState'
import SharedInputs from './components/SharedInputs'
import PanelGrid from './components/PanelGrid'
import ApiKeySection from './components/ApiKeySection'
import RunButton from './components/RunButton'
import HistoryDrawer from './components/HistoryDrawer'
import { callProvider } from './lib/api'
import { exportRuns } from './lib/exportRuns'
import { RotateCcw } from 'lucide-react'
import type { Run } from './types'

function App() {
  const [state, dispatch] = useLabState()

  const requiredProviders = new Set(state.panels.map(p => p.provider))
  const allKeysPresent = [...requiredProviders].every(p => state.apiKeys[p].trim().length > 0)
  const canRun =
    state.userMessage.trim().length > 0 &&
    state.panels.length > 0 &&
    allKeysPresent

  const handleRun = useCallback(async () => {
    if (!canRun || state.isRunning) return

    // Snapshot inputs at the moment Run was clicked — these go into the Run record
    // so history is immutable even if the user edits prompts afterward.
    const systemPrompt = state.systemPrompt
    const userMessage = state.userMessage
    const temperature = state.temperature
    const apiKeys = state.apiKeys
    const panelsSnapshot = state.panels

    dispatch({ type: 'RUN_START' })

    const results = await Promise.all(
      panelsSnapshot.map(panel => callProvider(panel, systemPrompt, userMessage, apiKeys, temperature))
    )

    const run: Run = {
      id: crypto.randomUUID(),
      systemPrompt,
      userMessage,
      temperature,
      timestamp: Date.now(),
      panels: results,
      notes: '',
    }

    dispatch({ type: 'RUN_COMPLETE', run })
  }, [canRun, state.isRunning, state.systemPrompt, state.userMessage, state.temperature, state.apiKeys, state.panels, dispatch])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        handleRun()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [handleRun])

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-white">PromptLab</h1>
      </header>

      <main className="mx-auto max-w-7xl p-6 pb-20 space-y-4">
        {/* ApiKeySection temporarily here; Plan 07-04 will move it to the header popover */}
        <ApiKeySection
          apiKeys={state.apiKeys}
          onSetKey={(provider, value) => dispatch({ type: 'SET_API_KEY', provider, value })}
        />

        <div className="space-y-2">
          <SharedInputs
            systemPrompt={state.systemPrompt}
            userMessage={state.userMessage}
            temperature={state.temperature}
            onSystemPromptChange={v => dispatch({ type: 'SET_SYSTEM_PROMPT', value: v })}
            onUserMessageChange={v => dispatch({ type: 'SET_USER_MESSAGE', value: v })}
            onTemperatureChange={v => dispatch({ type: 'SET_TEMPERATURE', value: v })}
          />

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <RunButton onClick={handleRun} disabled={state.isRunning || !canRun} />
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: 'CLEAR_INPUTS' })}
              disabled={state.isRunning}
              className="flex items-center gap-1.5 rounded-md border border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-300 hover:bg-gray-800 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-950 transition-colors"
              aria-label="Clear input fields"
              title="Clear input fields"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        <PanelGrid
          panels={state.panels}
          panelResults={state.panelResults}
          isRunning={state.isRunning}
          onAddPanel={() => dispatch({ type: 'ADD_PANEL' })}
          onRemovePanel={id => dispatch({ type: 'REMOVE_PANEL', panelId: id })}
          onChangeModel={(id, modelId) => dispatch({ type: 'SET_PANEL_MODEL', panelId: id, modelId })}
          onSetScore={(panelId, score) => {
            // Always target the most-recent run — score controls only appear on live panels.
            // state.runs[0] is the latest run because RUN_COMPLETE prepends.
            const latestRun = state.runs[0]
            if (!latestRun) return
            dispatch({ type: 'SET_SCORE', runId: latestRun.id, panelId, score })
          }}
        />
      </main>

      {/* HistoryDrawer is fixed-position; DOM placement after </main> keeps tree clean */}
      <HistoryDrawer
        runs={state.runs}
        onSetNotes={(runId, notes) => dispatch({ type: 'SET_NOTES', runId, notes })}
        onExport={() => exportRuns(state.runs)}
      />
    </div>
  )
}

export default App
