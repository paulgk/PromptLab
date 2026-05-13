import { useLabState } from './hooks/useLabState'
import SharedInputs from './components/SharedInputs'
import PanelGrid from './components/PanelGrid'
import ApiKeySection from './components/ApiKeySection'
import RunButton from './components/RunButton'

function App() {
  const [state, dispatch] = useLabState()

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

          <RunButton disabled />

          <PanelGrid
            panels={state.panels}
            onAddPanel={() => dispatch({ type: 'ADD_PANEL' })}
            onRemovePanel={id => dispatch({ type: 'REMOVE_PANEL', panelId: id })}
            onChangeModel={(id, modelId) => dispatch({ type: 'SET_PANEL_MODEL', panelId: id, modelId })}
          />
        </main>

        <aside className="w-80 border-l border-gray-800 bg-gray-900/50 overflow-y-auto p-4">
          <ApiKeySection
            apiKeys={state.apiKeys}
            onSetKey={(provider, value) => dispatch({ type: 'SET_API_KEY', provider, value })}
          />
          <div className="mt-6">
            <h2 className="text-sm font-medium text-gray-400 mb-4">History</h2>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default App
