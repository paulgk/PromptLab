import { useState, useEffect } from 'react'
import { X, Copy, Check } from 'lucide-react'
import { MODEL_CONFIGS, PROVIDER_BADGE } from '../constants/models'
import type { PanelResult } from '../types'

interface Props {
  result: PanelResult
  onClose: () => void
}

export default function PanelFocusOverlay({ result, onClose }: Props) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.responseText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Silent — same as Panel's copy behavior
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 dark:bg-gray-950/90 backdrop-blur-sm flex items-start justify-center p-2 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 my-2 sm:my-6"
        onClick={e => e.stopPropagation()}
      >
        {/* Header: model identity + actions */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${PROVIDER_BADGE[result.provider].className}`}>
              {PROVIDER_BADGE[result.provider].label}
            </span>
            <span className="text-sm font-medium text-gray-800 dark:text-gray-200 min-w-0 truncate">
              {MODEL_CONFIGS[result.modelId].label}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] text-gray-600 dark:text-gray-300">{result.latencyMs} ms</span>
              <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] text-gray-600 dark:text-gray-300">in {result.inputTokens}</span>
              <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] text-gray-600 dark:text-gray-300">out {result.outputTokens}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-gray-900"
              aria-label="Copy response"
              title="Copy response"
            >
              {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white dark:focus:ring-offset-gray-900"
              aria-label="Close"
              title="Close (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Response body */}
        <div className="rounded border border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-gray-800/50 p-4">
          <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">{result.responseText}</p>
        </div>
      </div>
    </div>
  )
}
