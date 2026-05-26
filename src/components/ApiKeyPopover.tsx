import { KeyRound } from 'lucide-react'
import ApiKeySection from './ApiKeySection'
import type { ApiKeys, Provider } from '../types'

const POPOVER_ID = 'api-key-popover'

interface Props {
  apiKeys: ApiKeys
  onSetKey: (provider: Provider, value: string) => void
}

export default function ApiKeyPopover({ apiKeys, onSetKey }: Props) {
  return (
    <>
      <button
        type="button"
        popovertarget={POPOVER_ID}
        className="flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
        aria-label="Open API key settings"
      >
        <KeyRound className="h-4 w-4" />
        API Keys
      </button>

      <div
        id={POPOVER_ID}
        popover="auto"
        className="m-0 mt-2 w-[min(320px,calc(100vw-2rem))] rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 text-gray-900 dark:text-gray-100 shadow-xl"
      >
        <ApiKeySection apiKeys={apiKeys} onSetKey={onSetKey} />
      </div>
    </>
  )
}
