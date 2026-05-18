import { useState, useEffect } from 'react'
import { ChevronUp, Download } from 'lucide-react'
import HistoryPanel from './HistoryPanel'
import type { Run } from '../types'

interface Props {
  runs: Run[]
  onSetNotes: (runId: string, notes: string) => void
  onExport: () => void
}

export default function HistoryDrawer({ runs, onSetNotes, onExport }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <aside className="fixed bottom-0 inset-x-0 z-40">
      {/* Content div — slides up/down above the handle. Must come FIRST in DOM
          so the handle (last child) is pinned at the viewport bottom. */}
      <div
        id="history-drawer-content"
        className={`bg-gray-900 border-t border-gray-800 overflow-y-auto transition-transform duration-200 max-h-[50vh] ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="p-4">
          <HistoryPanel runs={runs} onSetNotes={onSetNotes} />
        </div>
      </div>

      {/* Handle bar — always visible at the bottom.
          Uses div[role=button] (not <button>) to allow the nested Export <button>
          without violating HTML's prohibition on interactive-inside-interactive. */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(o => !o)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen(o => !o)
          }
        }}
        aria-expanded={open}
        aria-controls="history-drawer-content"
        className="w-full border-t border-gray-800 bg-gray-900 px-6 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-800/50 transition-colors select-none"
        aria-label="Toggle history drawer"
      >
        <div className="flex items-center gap-2">
          <ChevronUp
            className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${open ? '' : 'rotate-180'}`}
          />
          <span className="text-sm font-medium text-gray-300">History</span>
          <span className="text-xs text-gray-500">({runs.length})</span>
        </div>
        <button
          type="button"
          onClick={e => { e.stopPropagation(); onExport() }}
          disabled={runs.length === 0}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Export session as JSON"
          title="Export session as JSON"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>
      </div>
    </aside>
  )
}
