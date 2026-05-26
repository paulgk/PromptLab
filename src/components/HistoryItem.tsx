import { useState } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { MODEL_CONFIGS } from '../constants/models'
import type { Run } from '../types'

function truncate(text: string, max = 80): string {
  return text.length > max ? text.slice(0, max) + '…' : text
}

interface HistoryItemProps {
  run: Run
  onSetNotes: (notes: string) => void
}

export default function HistoryItem({ run, onSetNotes }: HistoryItemProps) {
  const [open, setOpen] = useState(false)

  const timeLabel = new Date(run.timestamp).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-start gap-2 rounded-md p-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors"
      >
        {open ? (
          <ChevronDown className="h-3 w-3 mt-0.5 shrink-0 text-gray-400 dark:text-gray-500" />
        ) : (
          <ChevronRight className="h-3 w-3 mt-0.5 shrink-0 text-gray-400 dark:text-gray-500" />
        )}
        <div className="flex-1 min-w-0 space-y-0.5">
          <p className="text-[10px] text-gray-400 dark:text-gray-500">{timeLabel}</p>
          <p className="text-xs text-gray-700 dark:text-gray-300 truncate">{truncate(run.userMessage, 80)}</p>
          <div className="flex flex-wrap gap-1">
            {run.panels.map(p => (
              <span
                key={p.panelId}
                className="text-[10px] rounded bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 text-gray-500 dark:text-gray-400"
              >
                {MODEL_CONFIGS[p.modelId].label}
                {p.score !== null && ` · ${p.score}/5`}
              </span>
            ))}
          </div>
        </div>
      </button>

      {open && (
        <div className="mt-1 ml-5 space-y-3 border-l border-gray-200 dark:border-gray-800 pl-3">
          <div>
            <p className="text-[10px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">
              System Prompt
            </p>
            {run.systemPrompt.length > 0 ? (
              <p className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
                {run.systemPrompt}
              </p>
            ) : (
              <p className="text-xs text-gray-400 dark:text-gray-600 italic">No system prompt</p>
            )}
          </div>

          <div>
            <p className="text-[10px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">
              User Message
            </p>
            <p className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
              {run.userMessage}
            </p>
          </div>

          <p className="text-[10px] text-gray-400 dark:text-gray-600">Temperature: {run.temperature}</p>

          {run.panels.map(p => (
            <div key={p.panelId} className="space-y-1">
              <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                {MODEL_CONFIGS[p.modelId].label}
                {p.score !== null && (
                  <span className="ml-2 text-gray-400 dark:text-gray-500">{p.score}/5</span>
                )}
              </p>
              {p.status === 'error' ? (
                <p className="text-xs text-red-500 dark:text-red-400 break-words">{p.errorMessage}</p>
              ) : (
                <div className="rounded border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-2 max-h-32 overflow-y-auto">
                  <p className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
                    {p.responseText}
                  </p>
                </div>
              )}
            </div>
          ))}

          <div>
            <p className="text-[10px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide">
              Notes
            </p>
            <textarea
              value={run.notes}
              onChange={e => onSetNotes(e.target.value)}
              placeholder="Notes for this run…"
              className="w-full text-xs text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded p-1.5 resize-y mt-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
              rows={2}
            />
          </div>
        </div>
      )}
    </div>
  )
}
