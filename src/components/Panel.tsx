import { useState } from 'react'
import { X, Loader2, AlertCircle, Copy, Check, Maximize2 } from 'lucide-react'
import { MODEL_IDS, MODEL_CONFIGS, PROVIDER_BADGE } from '../constants/models'
import type { PanelConfig, ModelId, PanelResult } from '../types'

const SCORES = [1, 2, 3, 4, 5] as const

interface Props {
  panel: PanelConfig
  canRemove: boolean
  result?: PanelResult
  isLoading: boolean
  onRemove: () => void
  onChangeModel: (modelId: ModelId) => void
  onSetScore: (score: 1 | 2 | 3 | 4 | 5 | null) => void
  uniqueWords?: Set<string>
  onExpand?: () => void
}

function errorLabel(errorType: PanelResult['errorType']): string {
  switch (errorType) {
    case 'auth': return 'Authentication failed'
    case 'rateLimit': return 'Rate limit exceeded'
    case 'network': return 'Connection failed'
    case 'generic': return 'Request failed'
    default: return 'Error'
  }
}

function renderHighlighted(text: string, unique: Set<string>) {
  // Split preserves word tokens as separate entries; non-word runs appear between them.
  // Example: "Hello, world" → ["", "Hello", ", ", "world", ""]
  const parts = text.split(/(\b\w+\b)/)
  return parts.map((part, i) => {
    if (unique.has(part.toLowerCase())) {
      return (
        <mark key={i} className="bg-yellow-500/30 text-yellow-200 rounded-sm px-0.5">
          {part}
        </mark>
      )
    }
    return <span key={i}>{part}</span>
  })
}

export default function Panel({ panel, canRemove, result, isLoading, onRemove, onChangeModel, onSetScore, uniqueWords, onExpand }: Props) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    if (!result || result.status !== 'success') return
    try {
      await navigator.clipboard.writeText(result.responseText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Silent — clipboard API can fail in non-secure contexts; no graceful fallback in v1
    }
  }

  function renderBody() {
    if (isLoading) {
      return (
        <div className="h-32 rounded border border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin text-blue-500 motion-reduce:opacity-50" />
          <span className="text-xs text-gray-500 dark:text-gray-400">Waiting for response…</span>
        </div>
      )
    }
    if (!result) {
      return (
        <div className="h-32 rounded border border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center">
          <span className="text-xs text-gray-400 dark:text-gray-600">Run the evaluation to see this panel's response</span>
        </div>
      )
    }
    if (result.status === 'error') {
      return (
        <div className="rounded border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 dark:text-red-400" />
            <span className="text-xs font-medium uppercase tracking-wide text-red-600 dark:text-red-400">
              {errorLabel(result.errorType)}
            </span>
          </div>
          <p className="text-xs text-red-700 dark:text-red-200/80 break-words">{result.errorMessage}</p>
        </div>
      )
    }
    return (
      <div className="space-y-2">
        <div className="rounded border border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-gray-800/50 p-3">
          <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
            {uniqueWords && uniqueWords.size > 0
              ? renderHighlighted(result.responseText, uniqueWords)
              : result.responseText}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-gray-400 dark:text-gray-500 mr-1">Rate:</span>
          {SCORES.map(s => {
            const selected = result.score === s
            return (
              <button
                key={s}
                type="button"
                onClick={() => onSetScore(selected ? null : s)}
                className={`text-xs w-8 h-8 rounded transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-gray-900 ${
                  selected
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
                aria-label={`Score ${s} out of 5`}
                aria-pressed={selected}
              >
                {s}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
      <div className="space-y-1.5">
        {/* Row 1: badge + model selector + remove */}
        <div className="flex items-center gap-2">
          <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${PROVIDER_BADGE[panel.provider].className}`}>
            {PROVIDER_BADGE[panel.provider].label}
          </span>
          <select
            value={panel.modelId}
            onChange={e => onChangeModel(e.target.value as ModelId)}
            aria-label="Model"
            className="flex-1 min-w-0 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 text-sm px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {MODEL_IDS.map(id => (
              <option key={id} value={id}>{MODEL_CONFIGS[id].label}</option>
            ))}
          </select>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="p-1 rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors shrink-0 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-gray-900"
              aria-label="Remove panel"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Row 2: stat chips + copy + expand — only when success */}
        {result?.status === 'success' && (
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] text-gray-600 dark:text-gray-300">{result.latencyMs} ms</span>
            <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] text-gray-600 dark:text-gray-300">in {result.inputTokens}</span>
            <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] text-gray-600 dark:text-gray-300">out {result.outputTokens}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700/50 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-gray-900"
              aria-label="Copy response"
              title="Copy response"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            {onExpand && (
              <button
                type="button"
                onClick={onExpand}
                className="p-1 rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700/50 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-gray-900"
                aria-label="Expand panel"
                title="Expand panel"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
      {renderBody()}
    </div>
  )
}
