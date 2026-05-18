import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenAI, ApiError as GoogleApiError } from '@google/genai'
import type { PanelConfig, PanelResult, ApiKeys } from '../types'

const MAX_TOKENS = 4096

// ─── Error classifiers ───────────────────────────────────────────────────────

function classifyAnthropicError(err: unknown): {
  errorType: 'auth' | 'rateLimit' | 'network' | 'generic'
  errorMessage: string
} {
  const errorMessage = err instanceof Error ? err.message : String(err)
  if (err instanceof Anthropic.AuthenticationError) {
    return { errorType: 'auth', errorMessage }
  }
  if (err instanceof Anthropic.RateLimitError) {
    return { errorType: 'rateLimit', errorMessage }
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return { errorType: 'network', errorMessage }
  }
  return { errorType: 'generic', errorMessage }
}

function classifyOpenAIError(err: unknown): {
  errorType: 'auth' | 'rateLimit' | 'network' | 'generic'
  errorMessage: string
} {
  const errorMessage = err instanceof Error ? err.message : String(err)
  if (err instanceof OpenAI.AuthenticationError) {
    return { errorType: 'auth', errorMessage }
  }
  if (err instanceof OpenAI.RateLimitError) {
    return { errorType: 'rateLimit', errorMessage }
  }
  // OpenAI does not include CORS headers on 401 responses, so the browser's fetch
  // rejects entirely — the SDK never sees the status code and wraps it as
  // APIConnectionError. Treat the generic "Connection error." as a possible auth
  // failure and surface both possibilities to the user.
  if (err instanceof OpenAI.APIConnectionError) {
    if (errorMessage === 'Connection error.') {
      return { errorType: 'auth', errorMessage: 'Connection error — check your OpenAI API key.' }
    }
    return { errorType: 'network', errorMessage }
  }
  return { errorType: 'generic', errorMessage }
}

function classifyGoogleError(err: unknown): {
  errorType: 'auth' | 'rateLimit' | 'network' | 'generic'
  errorMessage: string
} {
  const errorMessage = err instanceof Error ? err.message : String(err)
  if (err instanceof GoogleApiError && (err.status === 401 || err.status === 403)) {
    return { errorType: 'auth', errorMessage }
  }
  if (err instanceof GoogleApiError && err.status === 429) {
    return { errorType: 'rateLimit', errorMessage }
  }
  if (err instanceof TypeError) {
    return { errorType: 'network', errorMessage }
  }
  return { errorType: 'generic', errorMessage }
}

// ─── Per-provider call functions ─────────────────────────────────────────────

async function callAnthropic(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  temperature: number,
): Promise<PanelResult> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  const start = performance.now()
  try {
    const msg = await client.messages.create({
      model: panel.modelId,
      max_tokens: MAX_TOKENS,
      temperature,
      system: systemPrompt || undefined,
      messages: [{ role: 'user', content: userMessage }],
    })
    const latencyMs = Math.round(performance.now() - start)
    const text = msg.content
      .filter(b => b.type === 'text')
      .map(b => (b as { type: 'text'; text: string }).text)
      .join('')
    return {
      panelId: panel.id,
      modelId: panel.modelId,
      provider: panel.provider,
      responseText: text,
      latencyMs,
      inputTokens: msg.usage.input_tokens,
      outputTokens: msg.usage.output_tokens,
      score: null,
      status: 'success',
      errorType: null,
      errorMessage: null,
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start)
    const { errorType, errorMessage } = classifyAnthropicError(err)
    return {
      panelId: panel.id,
      modelId: panel.modelId,
      provider: panel.provider,
      responseText: '',
      latencyMs,
      inputTokens: 0,
      outputTokens: 0,
      score: null,
      status: 'error',
      errorType,
      errorMessage,
    }
  }
}

async function callOpenAI(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  temperature: number,
): Promise<PanelResult> {
  const client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true })
  const start = performance.now()
  try {
    const completion = await client.chat.completions.create({
      model: panel.modelId,
      max_tokens: MAX_TOKENS,
      temperature,
      messages: [
        ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
        { role: 'user' as const, content: userMessage },
      ],
    })
    const latencyMs = Math.round(performance.now() - start)
    const text = completion.choices[0].message.content ?? ''
    const inputTokens = completion.usage?.prompt_tokens ?? 0
    const outputTokens = completion.usage?.completion_tokens ?? 0
    return {
      panelId: panel.id,
      modelId: panel.modelId,
      provider: panel.provider,
      responseText: text,
      latencyMs,
      inputTokens,
      outputTokens,
      score: null,
      status: 'success',
      errorType: null,
      errorMessage: null,
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start)
    const { errorType, errorMessage } = classifyOpenAIError(err)
    return {
      panelId: panel.id,
      modelId: panel.modelId,
      provider: panel.provider,
      responseText: '',
      latencyMs,
      inputTokens: 0,
      outputTokens: 0,
      score: null,
      status: 'error',
      errorType,
      errorMessage,
    }
  }
}

async function callGoogle(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  temperature: number,
): Promise<PanelResult> {
  const ai = new GoogleGenAI({ apiKey })
  const start = performance.now()
  try {
    const response = await ai.models.generateContent({
      model: panel.modelId,
      contents: userMessage,
      config: {
        ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
        maxOutputTokens: MAX_TOKENS,
        temperature,
      },
    })
    const latencyMs = Math.round(performance.now() - start)
    const text = response.text ?? ''
    const inputTokens = response.usageMetadata?.promptTokenCount ?? 0
    const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0
    return {
      panelId: panel.id,
      modelId: panel.modelId,
      provider: panel.provider,
      responseText: text,
      latencyMs,
      inputTokens,
      outputTokens,
      score: null,
      status: 'success',
      errorType: null,
      errorMessage: null,
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start)
    const { errorType, errorMessage } = classifyGoogleError(err)
    return {
      panelId: panel.id,
      modelId: panel.modelId,
      provider: panel.provider,
      responseText: '',
      latencyMs,
      inputTokens: 0,
      outputTokens: 0,
      score: null,
      status: 'error',
      errorType,
      errorMessage,
    }
  }
}

// ─── Exported dispatcher ──────────────────────────────────────────────────────

export async function callProvider(
  panel: PanelConfig,
  systemPrompt: string,
  userMessage: string,
  apiKeys: ApiKeys,
  temperature: number,
): Promise<PanelResult> {
  switch (panel.provider) {
    case 'anthropic':
      return callAnthropic(panel, systemPrompt, userMessage, apiKeys.anthropic, temperature)
    case 'openai':
      return callOpenAI(panel, systemPrompt, userMessage, apiKeys.openai, temperature)
    case 'google':
      return callGoogle(panel, systemPrompt, userMessage, apiKeys.google, temperature)
  }
}
