import { Plus } from 'lucide-react'
import Panel from './Panel'
import type { PanelConfig, ModelId, PanelResult } from '../types'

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
            />
          )
        })}
      </div>
      <button
        type="button"
        onClick={onAddPanel}
        className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
      >
        <Plus className="h-4 w-4" />
        Add Panel
      </button>
    </div>
  )
}
