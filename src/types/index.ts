export type Provider = 'anthropic' | 'openai' | 'google'

export type ModelId =
  | 'claude-opus-4-7'
  | 'claude-sonnet-4-6'
  | 'gpt-4.1'
  | 'gpt-4.1-mini'
  | 'gemini-2.5-pro'
  | 'gemini-2.5-flash'

export interface PanelConfig {
  id: string
  modelId: ModelId
  provider: Provider
}

export interface PanelResult {
  panelId: string
  modelId: ModelId
  provider: Provider
  responseText: string
  latencyMs: number
  inputTokens: number
  outputTokens: number
  score: 1 | 2 | 3 | 4 | 5 | null
  status: 'success' | 'error'
  errorType: 'auth' | 'rateLimit' | 'network' | 'generic' | null
  errorMessage: string | null
}

export interface Run {
  id: string
  systemPrompt: string
  userMessage: string
  temperature: number
  timestamp: number
  panels: PanelResult[]
  notes: string
}

export interface ApiKeys {
  anthropic: string
  openai: string
  google: string
}
