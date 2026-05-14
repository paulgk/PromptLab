import { useLabState } from './hooks/useLabState'
import SharedInputs from './components/SharedInputs'
import PanelGrid from './components/PanelGrid'
import ApiKeySection from './components/ApiKeySection'
import RunButton from './components/RunButton'
import HistoryPanel from './components/HistoryPanel'
import { callProvider } from './lib/api'
import { exportRuns } from './lib/exportRuns'
import { Download } from 'lucide-react'
import type { Run } from './types'

function App() {
  const [state, dispatch] = useLabState()

  const requiredProviders = new Set(state.panels.map(p => p.provider))
  const allKeysPresent = [...requiredProviders].every(p => state.apiKeys[p].trim().length > 0)
  const canRun =
    state.userMessage.trim().length > 0 &&
    state.panels.length > 0 &&
    allKeysPresent

  async function handleRun() {
    if (!canRun || state.isRunning) return

    // Snapshot inputs at the moment Run was clicked — these go into the Run record
    // so history is immutable even if the user edits prompts afterward.
    const systemPrompt = state.systemPrompt
    const userMessage = state.userMessage
    const apiKeys = state.apiKeys
    const panelsSnapshot = state.panels

    dispatch({ type: 'RUN_START' })

    const results = await Promise.all(
      panelsSnapshot.map(panel => callProvider(panel, systemPrompt, userMessage, apiKeys))
    )

    const run: Run = {
      id: crypto.randomUUID(),
      systemPrompt,
      userMessage,
      temperature: 0,
      timestamp: Date.now(),
      panels: results,
      notes: '',
    }

    dispatch({ type: 'RUN_COMPLETE', run })
  }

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
            onSystemPromptChange={v => dispatch({ type: 'SET_SYSTEM_PROMPT', value: v })}
            onUserMessageChange={v => dispatch({ type: 'SET_USER_MESSAGE', value: v })}
          />

          <RunButton onClick={handleRun} disabled={state.isRunning || !canRun} />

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
