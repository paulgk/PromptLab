import type { ModelId, Provider } from '../types'

export interface ModelConfig {
  provider: Provider
  label: string
}

export const MODEL_CONFIGS: Record<ModelId, ModelConfig> = {
  'claude-opus-4-7':   { provider: 'anthropic', label: 'Claude Opus 4.7' },
  'claude-sonnet-4-6': { provider: 'anthropic', label: 'Claude Sonnet 4.6' },
  'gpt-4.1':           { provider: 'openai',    label: 'GPT-4.1' },
  'gpt-4.1-mini':      { provider: 'openai',    label: 'GPT-4.1 mini' },
  'gemini-2.5-pro':    { provider: 'google',    label: 'Gemini 2.5 Pro' },
  'gemini-2.5-flash':  { provider: 'google',    label: 'Gemini 2.5 Flash' },
}

export const MODEL_IDS = Object.keys(MODEL_CONFIGS) as ModelId[]
export const DEFAULT_MODEL_ID: ModelId = 'claude-sonnet-4-6'

export function getProvider(modelId: ModelId): Provider {
  return MODEL_CONFIGS[modelId].provider
}

export const PROVIDER_BADGE: Record<Provider, { label: string; className: string }> = {
  anthropic: { label: 'Anthropic', className: 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-300/60 dark:border-purple-500/40' },
  openai:    { label: 'OpenAI',    className: 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 border border-green-300/60 dark:border-green-500/40' },
  google:    { label: 'Google',    className: 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-300/60 dark:border-blue-500/40' },
}
