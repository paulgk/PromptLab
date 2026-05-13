import type { ModelId, Provider } from '../types'

export interface ModelConfig {
  provider: Provider
  label: string
}

export const MODEL_CONFIGS: Record<ModelId, ModelConfig> = {
  'claude-sonnet-4-5': { provider: 'anthropic', label: 'Claude Sonnet 4.5' },
  'claude-haiku-4-5':  { provider: 'anthropic', label: 'Claude Haiku 4.5' },
  'gpt-4o':            { provider: 'openai',    label: 'GPT-4o' },
  'gpt-4o-mini':       { provider: 'openai',    label: 'GPT-4o mini' },
  'gemini-2.5-pro':    { provider: 'google',    label: 'Gemini 2.5 Pro' },
  'gemini-2.5-flash':  { provider: 'google',    label: 'Gemini 2.5 Flash' },
}

export const MODEL_IDS = Object.keys(MODEL_CONFIGS) as ModelId[]
export const DEFAULT_MODEL_ID: ModelId = 'claude-sonnet-4-5'

export function getProvider(modelId: ModelId): Provider {
  return MODEL_CONFIGS[modelId].provider
}
