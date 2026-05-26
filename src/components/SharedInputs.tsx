import { useState, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'

interface Props {
  systemPrompt: string
  userMessage: string
  temperature: number
  onSystemPromptChange: (v: string) => void
  onUserMessageChange: (v: string) => void
  onTemperatureChange: (v: number) => void
}

const STORAGE_KEY = 'promptlab.systemPromptOpen'

export default function SharedInputs({
  systemPrompt,
  userMessage,
  temperature,
  onSystemPromptChange,
  onUserMessageChange,
  onTemperatureChange,
}: Props) {
  const [systemOpen, setSystemOpen] = useState<boolean>(() => {
    return sessionStorage.getItem(STORAGE_KEY) === 'true'
  })

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, String(systemOpen))
  }, [systemOpen])

  return (
    <div className="space-y-3">
      {/* System Prompt — collapsible */}
      <div>
        <button
          type="button"
          onClick={() => setSystemOpen(o => !o)}
          aria-expanded={systemOpen}
          aria-controls="system-prompt-textarea"
          className="flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
        >
          <ChevronRight
            className={`h-3.5 w-3.5 transition-transform duration-150 ${systemOpen ? 'rotate-90' : ''}`}
          />
          System Prompt
        </button>
        {systemOpen && (
          <textarea
            id="system-prompt-textarea"
            value={systemPrompt}
            onChange={e => onSystemPromptChange(e.target.value)}
            rows={4}
            placeholder="You are a helpful assistant..."
            className="mt-1 w-full resize-y rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        )}
      </div>

      {/* User Message + inline temperature */}
      <div>
        <label htmlFor="user-message" className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">User Message</label>
        <textarea
          id="user-message"
          value={userMessage}
          onChange={e => onUserMessageChange(e.target.value)}
          rows={3}
          placeholder="Enter your evaluation prompt..."
          className="w-full resize-y rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-2">
          <label className="text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">Temperature</label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={temperature}
            onChange={e => onTemperatureChange(parseFloat(e.target.value))}
            className="w-32 sm:w-32 accent-blue-500"
            aria-label="Temperature"
          />
          <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums w-6 text-right">{temperature.toFixed(1)}</span>
        </div>
      </div>
    </div>
  )
}
