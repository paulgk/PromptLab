import { useState, useEffect } from 'react'
import { Plus, GitCompare } from 'lucide-react'
import Panel from './Panel'
import PanelFocusOverlay from './PanelFocusOverlay'
import type { PanelConfig, ModelId, PanelResult } from '../types'
import { computeUniqueWords } from '../lib/computeDiff'

interface Props {
  panels: PanelConfig[]
  panelResults: Record<string, PanelResult>
  isRunning: boolean
  onAddPanel: () => void
  onRemovePanel: (panelId: string) => void
  onChangeModel: (panelId: string, modelId: ModelId) => void
  onSetScore: (panelId: string, score: 1 | 2 | 3 | 4 | 5 | null) => void
}

export default function PanelGrid({ panels, panelResults, isRunning, onAddPanel, onRemovePanel, onChangeModel, onSetScore }: Props) {
  const [diffMode, setDiffMode] = useState(false)
  const [focusedPanelId, setFocusedPanelId] = useState<string | null>(null)

  useEffect(() => {
    if (isRunning) setDiffMode(false)
  }, [isRunning])

  const focusedResult =
    focusedPanelId != null && panelResults[focusedPanelId]?.status === 'success'
      ? panelResults[focusedPanelId]
      : null

  const successPanels = panels.filter(p => panelResults[p.id]?.status === 'success')
  const diffAvailable = successPanels.length >= 2

  const panelTexts: Record<string, string> = {}
  for (const p of successPanels) {
    const r = panelResults[p.id]
    if (r && r.status === 'success') panelTexts[p.id] = r.responseText
  }
  const uniqueWordsByPanel = diffMode && diffAvailable ? computeUniqueWords(panelTexts) : {}

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {panels.map(panel => {
          const result = panelResults[panel.id]
          const isLoading = isRunning && !result
          return (
            <Panel
              key={panel.id}
              panel={panel}
              canRemove={panels.length > 1}
              result={result}
              isLoading={isLoading}
              onRemove={() => onRemovePanel(panel.id)}
              onChangeModel={(modelId) => onChangeModel(panel.id, modelId)}
              onSetScore={(score) => onSetScore(panel.id, score)}
              uniqueWords={uniqueWordsByPanel[panel.id]}
              onExpand={() => setFocusedPanelId(panel.id)}
            />
          )
        })}
      </div>
      <div className="flex items-center gap-4">
        {diffAvailable && (
          <button
            type="button"
            onClick={() => setDiffMode(d => !d)}
            aria-pressed={diffMode}
            className={`flex items-center gap-1.5 text-sm py-1 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 rounded ${
              diffMode ? 'text-yellow-600 dark:text-yellow-300' : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <GitCompare className="h-4 w-4" />
            {diffMode ? 'Differences on' : 'Highlight differences'}
          </button>
        )}
        <button
          type="button"
          onClick={onAddPanel}
          className="flex items-center gap-2 text-sm py-1 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
        >
          <Plus className="h-4 w-4" />
          Add Panel
        </button>
      </div>
      {focusedResult && (
        <PanelFocusOverlay
          result={focusedResult}
          onClose={() => setFocusedPanelId(null)}
        />
      )}
    </div>
  )
}
