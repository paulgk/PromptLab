import HistoryItem from './HistoryItem'
import type { Run } from '../types'

interface HistoryPanelProps {
  runs: Run[]
}

export default function HistoryPanel({ runs }: HistoryPanelProps) {
  if (runs.length === 0) {
    return (
      <p className="text-xs text-gray-600 text-center py-4">
        No runs yet. Hit Run to start comparing.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {runs.map(run => (
        <HistoryItem key={run.id} run={run} />
      ))}
    </div>
  )
}
