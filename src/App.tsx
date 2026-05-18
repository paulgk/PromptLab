import { useCallback, useEffect } from 'react'
import { useLabState } from './hooks/useLabState'
import SharedInputs from './components/SharedInputs'
import PanelGrid from './components/PanelGrid'
import ApiKeySection from './components/ApiKeySection'
import RunButton from './components/RunButton'
import HistoryPanel from './components/HistoryPanel'
import { callProvider } from './lib/api'
import { exportRuns } from './lib/exportRuns'
import { Download, RotateCcw } from 'lucide-react'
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

      <div className="flex h-[calc(100vh-57px)]">
        <main className="flex-1 overflow-y-auto p-6 space-y-4">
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

        <aside className="w-80 border-l border-gray-800 bg-gray-900/50 overflow-y-auto p-4">
          <ApiKeySection
            apiKeys={state.apiKeys}
            onSetKey={(provider, value) => dispatch({ type: 'SET_API_KEY', provider, value })}
          />
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-gray-400">History</h2>
              <button
                type="button"
                onClick={() => exportRuns(state.runs)}
                disabled={state.runs.length === 0}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Export session as JSON"
                title="Export session as JSON"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </button>
            </div>
            <HistoryPanel
              runs={state.runs}
              onSetNotes={(runId, notes) => dispatch({ type: 'SET_NOTES', runId, notes })}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}

export default App
