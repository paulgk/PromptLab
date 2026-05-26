import HistoryItem from './HistoryItem'
import type { Run } from '../types'

interface HistoryPanelProps {
  runs: Run[]
  onSetNotes: (runId: string, notes: string) => void
}

export default function HistoryPanel({ runs, onSetNotes }: HistoryPanelProps) {
  if (runs.length === 0) {
    return (
      <p className="text-xs text-gray-600 dark:text-gray-400 text-center py-4">
        No runs yet. Press Run to start your first evaluation.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {runs.map(run => (
        <HistoryItem
          key={run.id}
          run={run}
          onSetNotes={(notes) => onSetNotes(run.id, notes)}
        />
      ))}
    </div>
  )
}
