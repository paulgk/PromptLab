import { useCallback, useEffect, useState } from 'react'
import { useLabState } from './hooks/useLabState'
import SharedInputs from './components/SharedInputs'
import PanelGrid from './components/PanelGrid'
import ApiKeyPopover from './components/ApiKeyPopover'
import RunButton from './components/RunButton'
import HistoryDrawer from './components/HistoryDrawer'
import { callProvider } from './lib/api'
import { exportRuns } from './lib/exportRuns'
import { RotateCcw, Sun, Moon } from 'lucide-react'
import TipsBar from './components/TipsBar'
import type { Run } from './types'

function useDarkMode() {
  const [dark, setDark] = useState<boolean>(() => {
    const stored = localStorage.getItem('promptlab.theme')
    if (stored !== null) return stored === 'dark'
    return true // default dark
  })

  useEffect(() => {
    const html = document.documentElement
    if (dark) {
      html.classList.add('dark')
    } else {
      html.classList.remove('dark')
    }
    localStorage.setItem('promptlab.theme', dark ? 'dark' : 'light')
  }, [dark])

  return [dark, setDark] as const
}

function App() {
  const [state, dispatch] = useLabState()
  const [dark, setDark] = useDarkMode()

  const requiredProviders = new Set(state.panels.map(p => p.provider))
  const allKeysPresent = [...requiredProviders].every(p => state.apiKeys[p].trim().length > 0)
  const missingKeys = !allKeysPresent
  const missingMessage = state.userMessage.trim().length === 0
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

  const runStatusMessage = state.isRunning ? 'Running comparison…' : state.runs.length > 0 && !state.isRunning ? 'Results ready.' : ''

  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">{runStatusMessage}</div>
      <header className="border-b border-gray-200 dark:border-gray-800 px-4 sm:px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">PromptLab</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDark(d => !d)}
            className="flex items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <ApiKeyPopover
            apiKeys={state.apiKeys}
            onSetKey={(provider, value) => dispatch({ type: 'SET_API_KEY', provider, value })}
          />
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 pb-24 sm:p-6 sm:pb-20 space-y-4">
        <div className="space-y-2">
          <SharedInputs
            systemPrompt={state.systemPrompt}
            userMessage={state.userMessage}
            temperature={state.temperature}
            onSystemPromptChange={v => dispatch({ type: 'SET_SYSTEM_PROMPT', value: v })}
            onUserMessageChange={v => dispatch({ type: 'SET_USER_MESSAGE', value: v })}
            onTemperatureChange={v => dispatch({ type: 'SET_TEMPERATURE', value: v })}
          />

          <TipsBar
            missingKeys={missingKeys}
            missingMessage={missingMessage}
            hasRuns={state.runs.length > 0}
          />

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <RunButton onClick={handleRun} disabled={state.isRunning || !canRun} />
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: 'CLEAR_INPUTS' })}
              disabled={state.isRunning}
              className="flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 transition-colors"
              aria-label="Clear inputs"
              title="Clear inputs"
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

      <HistoryDrawer
        runs={state.runs}
        onSetNotes={(runId, notes) => dispatch({ type: 'SET_NOTES', runId, notes })}
        onExport={() => exportRuns(state.runs)}
      />
    </div>
  )
}

export default App
