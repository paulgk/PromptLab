import { useState } from 'react'
import { KeyRound, MessageSquare, History, X, Keyboard } from 'lucide-react'

interface Tip {
  id: string
  icon: React.ReactNode
  text: string
  /** If true, this tip only shows when its condition is unmet and auto-hides when met */
  conditional?: boolean
}

interface Props {
  missingKeys: boolean
  missingMessage: boolean
  hasRuns: boolean
}

export default function TipsBar({ missingKeys, missingMessage, hasRuns }: Props) {
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('promptlab.tips.dismissed')
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch {
      return new Set()
    }
  })

  function dismiss(id: string) {
    setDismissed(prev => {
      const next = new Set(prev)
      next.add(id)
      try {
        localStorage.setItem('promptlab.tips.dismissed', JSON.stringify([...next]))
      } catch { /* ignore */ }
      return next
    })
  }

  const tips: (Tip & { show: boolean })[] = [
    {
      id: 'api-keys',
      icon: <KeyRound className="h-3.5 w-3.5 shrink-0" />,
      text: 'Add your API key: click "API Keys" in the top-right corner.',
      show: missingKeys,
      conditional: true,
    },
    {
      id: 'user-message',
      icon: <MessageSquare className="h-3.5 w-3.5 shrink-0" />,
      text: 'Enter a prompt in the User Message field to enable Run.',
      show: missingMessage,
      conditional: true,
    },
    {
      id: 'history',
      icon: <History className="h-3.5 w-3.5 shrink-0" />,
      text: 'Your runs are saved. Open History at the bottom of the page to review them.',
      show: hasRuns && !dismissed.has('history'),
      conditional: false,
    },
    {
      id: 'shortcut',
      icon: <Keyboard className="h-3.5 w-3.5 shrink-0" />,
      text: 'Press ⌘ Enter (or Ctrl Enter) to run without using the mouse.',
      show: !dismissed.has('shortcut'),
      conditional: false,
    },
  ]

  const visible = tips.filter(t => t.show)
  if (visible.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {visible.map(tip => (
        <div
          key={tip.id}
          className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs ${
            tip.conditional
              ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
              : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400'
          }`}
        >
          {tip.icon}
          <span>{tip.text}</span>
          {!tip.conditional && (
            <button
              type="button"
              onClick={() => dismiss(tip.id)}
              className="ml-1 opacity-50 hover:opacity-100 transition-opacity focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
              aria-label="Dismiss tip"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
