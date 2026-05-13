import { X } from 'lucide-react'
import { MODEL_IDS, MODEL_CONFIGS } from '../constants/models'
import type { PanelConfig, ModelId } from '../types'

interface Props {
  panel: PanelConfig
  canRemove: boolean
  onRemove: () => void
  onChangeModel: (modelId: ModelId) => void
}

export default function Panel({ panel, canRemove, onRemove, onChangeModel }: Props) {
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <select
          value={panel.modelId}
          onChange={e => onChangeModel(e.target.value as ModelId)}
          className="flex-1 rounded-md bg-gray-800 border border-gray-700 text-gray-100 text-sm px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          {MODEL_IDS.map(id => (
            <option key={id} value={id}>{MODEL_CONFIGS[id].label}</option>
          ))}
        </select>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="ml-2 p-1.5 text-gray-500 hover:text-gray-300 transition-colors"
            aria-label="Remove panel"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="h-32 rounded border border-gray-700/50 bg-gray-800/50 flex items-center justify-center">
        <span className="text-xs text-gray-600">Response appears here after Run</span>
      </div>
    </div>
  )
}
