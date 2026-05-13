import { X, Loader2, AlertCircle } from 'lucide-react'
import { MODEL_IDS, MODEL_CONFIGS } from '../constants/models'
import type { PanelConfig, ModelId, PanelResult } from '../types'

interface Props {
  panel: PanelConfig
  canRemove: boolean
  result?: PanelResult
  isLoading: boolean
  onRemove: () => void
  onChangeModel: (modelId: ModelId) => void
}

function errorLabel(errorType: PanelResult['errorType']): string {
  switch (errorType) {
    case 'auth': return 'Authentication failed'
    case 'rateLimit': return 'Rate limit exceeded'
    case 'network': return 'Network error'
    case 'generic': return 'API error'
    default: return 'Error'
  }
}

export default function Panel({ panel, canRemove, result, isLoading, onRemove, onChangeModel }: Props) {
  function renderBody() {
    if (isLoading) {
      return (
        <div className="h-32 rounded border border-gray-700/50 bg-gray-800/50 flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
          <span className="text-xs text-gray-400">Running...</span>
        </div>
      )
    }
    if (!result) {
      return (
        <div className="h-32 rounded border border-gray-700/50 bg-gray-800/50 flex items-center justify-center">
          <span className="text-xs text-gray-600">Response appears here after Run</span>
        </div>
      )
    }
    if (result.status === 'error') {
      return (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400" />
            <span className="text-xs font-medium uppercase tracking-wide text-red-400">
              {errorLabel(result.errorType)}
            </span>
          </div>
          <p className="text-xs text-red-200/80 break-words">{result.errorMessage}</p>
        </div>
      )
    }
    return (
      <div className="space-y-2">
        <div className="rounded border border-gray-700/50 bg-gray-800/50 p-3 max-h-64 overflow-y-auto">
          <p className="text-sm text-gray-100 whitespace-pre-wrap break-words">{result.responseText}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px]">
          <span className="rounded bg-gray-800 px-2 py-0.5 text-gray-300">
            {result.latencyMs} ms
          </span>
          <span className="rounded bg-gray-800 px-2 py-0.5 text-gray-300">
            in {result.inputTokens}
          </span>
          <span className="rounded bg-gray-800 px-2 py-0.5 text-gray-300">
            out {result.outputTokens}
          </span>
        </div>
      </div>
    )
  }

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
      {renderBody()}
    </div>
  )
}
