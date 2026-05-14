import type { Run } from '../types'

/**
 * Serializes the session's runs array as JSON and triggers a browser file download.
 *
 * Important: JSON.stringify preserves explicit null values but silently drops undefined.
 * PanelResult.score is typed as `1 | 2 | 3 | 4 | 5 | null` and initialized to null in
 * src/lib/api.ts, so unscored panels serialize as `"score": null` (satisfies EXPO-02).
 *
 * URL.revokeObjectURL is called immediately after the click to release the blob and
 * avoid the memory leak that accrues if revoke is skipped.
 */
export function exportRuns(runs: Run[]): void {
  const json = JSON.stringify(runs, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `promptlab-${Date.now()}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
