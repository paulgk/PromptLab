import { useReducer } from 'react'
import type { PanelConfig, ApiKeys, ModelId, Provider } from '../types'
import { DEFAULT_MODEL_ID, MODEL_CONFIGS } from '../constants/models'

export interface LabState {
  systemPrompt: string
  userMessage: string
  panels: PanelConfig[]
  apiKeys: ApiKeys
}

export type LabAction =
  | { type: 'SET_SYSTEM_PROMPT'; value: string }
  | { type: 'SET_USER_MESSAGE'; value: string }
  | { type: 'ADD_PANEL' }
  | { type: 'REMOVE_PANEL'; panelId: string }
  | { type: 'SET_PANEL_MODEL'; panelId: string; modelId: ModelId }
  | { type: 'SET_API_KEY'; provider: Provider; value: string }

function makePanel(modelId: ModelId = DEFAULT_MODEL_ID): PanelConfig {
  return {
    id: crypto.randomUUID(),
    modelId,
    provider: MODEL_CONFIGS[modelId].provider,
  }
}

const initialState: LabState = {
  systemPrompt: '',
  userMessage: '',
  panels: [makePanel(), makePanel()],
  apiKeys: { anthropic: '', openai: '', google: '' },
}

function labReducer(state: LabState, action: LabAction): LabState {
  switch (action.type) {
    case 'SET_SYSTEM_PROMPT':
      return { ...state, systemPrompt: action.value }
    case 'SET_USER_MESSAGE':
      return { ...state, userMessage: action.value }
    case 'ADD_PANEL':
      return { ...state, panels: [...state.panels, makePanel()] }
    case 'REMOVE_PANEL':
      if (state.panels.length <= 1) return state
      return { ...state, panels: state.panels.filter(p => p.id !== action.panelId) }
    case 'SET_PANEL_MODEL':
      return {
        ...state,
        panels: state.panels.map(p =>
          p.id === action.panelId
            ? { ...p, modelId: action.modelId, provider: MODEL_CONFIGS[action.modelId].provider }
            : p
        ),
      }
    case 'SET_API_KEY':
      return { ...state, apiKeys: { ...state.apiKeys, [action.provider]: action.value } }
    default:
      return state
  }
}

export function useLabState() {
  return useReducer(labReducer, initialState)
}
