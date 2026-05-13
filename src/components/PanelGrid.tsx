import { Plus } from 'lucide-react'
import Panel from './Panel'
import type { PanelConfig, ModelId } from '../types'

interface Props {
  panels: PanelConfig[]
  onAddPanel: () => void
  onRemovePanel: (panelId: string) => void
  onChangeModel: (panelId: string, modelId: ModelId) => void
}

export default function PanelGrid({ panels, onAddPanel, onRemovePanel, onChangeModel }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {panels.map(panel => (
          <Panel
            key={panel.id}
            panel={panel}
            canRemove={panels.length > 1}
            onRemove={() => onRemovePanel(panel.id)}
            onChangeModel={(modelId) => onChangeModel(panel.id, modelId)}
          />
        ))}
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
