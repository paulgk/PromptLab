import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { ApiKeys, Provider } from '../types'

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
}

function ApiKeyField({ label, value, onChange }: FieldProps) {
  const [visible, setVisible] = useState(false)
  const id = `api-key-${label.toLowerCase()}`
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-gray-500 dark:text-gray-400">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-..."
          className="w-full rounded-md bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 px-3 py-2 pr-9 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          className="absolute inset-y-0 right-0 px-3 text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-inset rounded-r-md"
          aria-label={visible ? 'Hide key' : 'Show key'}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500">Your key lives only in this browser session.</p>
    </div>
  )
}

interface Props {
  apiKeys: ApiKeys
  onSetKey: (provider: Provider, value: string) => void
}

export default function ApiKeySection({ apiKeys, onSetKey }: Props) {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">API Keys</h2>
      <ApiKeyField label="Anthropic" value={apiKeys.anthropic} onChange={v => onSetKey('anthropic', v)} />
      <ApiKeyField label="OpenAI"    value={apiKeys.openai}    onChange={v => onSetKey('openai', v)} />
      <ApiKeyField label="Google"    value={apiKeys.google}    onChange={v => onSetKey('google', v)} />
    </div>
  )
}
