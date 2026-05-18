import { useReducer } from 'react'
import type { PanelConfig, ApiKeys, ModelId, Provider, PanelResult, Run } from '../types'
import { DEFAULT_MODEL_ID, MODEL_CONFIGS } from '../constants/models'

export interface LabState {
  systemPrompt: string
  userMessage: string
  temperature: number
  panels: PanelConfig[]
  apiKeys: ApiKeys
  isRunning: boolean
  panelResults: Record<string, PanelResult>
  runs: Run[]
}

export type LabAction =
  | { type: 'SET_SYSTEM_PROMPT'; value: string }
  | { type: 'SET_USER_MESSAGE'; value: string }
  | { type: 'SET_TEMPERATURE'; value: number }
  | { type: 'CLEAR_INPUTS' }
  | { type: 'ADD_PANEL' }
  | { type: 'REMOVE_PANEL'; panelId: string }
  | { type: 'SET_PANEL_MODEL'; panelId: string; modelId: ModelId }
  | { type: 'SET_API_KEY'; provider: Provider; value: string }
  | { type: 'RUN_START' }
  | { type: 'RUN_COMPLETE'; run: Run }
  | { type: 'SET_SCORE'; runId: string; panelId: string; score: 1 | 2 | 3 | 4 | 5 | null }
  | { type: 'SET_NOTES'; runId: string; notes: string }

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
  temperature: 0.7,
  panels: [makePanel(), makePanel()],
  apiKeys: { anthropic: '', openai: '', google: '' },
  isRunning: false,
  panelResults: {},
  runs: [],
}

function labReducer(state: LabState, action: LabAction): LabState {
  switch (action.type) {
    case 'SET_SYSTEM_PROMPT':
      return { ...state, systemPrompt: action.value }
    case 'SET_USER_MESSAGE':
      return { ...state, userMessage: action.value }
    case 'SET_TEMPERATURE':
      return { ...state, temperature: action.value }
    case 'CLEAR_INPUTS':
      return { ...state, systemPrompt: '', userMessage: '', temperature: 0.7 }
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
    case 'RUN_START':
      return { ...state, isRunning: true, panelResults: {} }
    case 'RUN_COMPLETE': {
      const panelResults: Record<string, PanelResult> = {}
      for (const result of action.run.panels) {
        panelResults[result.panelId] = result
      }
      return {
        ...state,
        isRunning: false,
        panelResults,
        runs: [action.run, ...state.runs],
      }
    }
    case 'SET_SCORE': {
      const updatedRuns = state.runs.map(run =>
        run.id !== action.runId
          ? run
          : {
              ...run,
              panels: run.panels.map(p =>
                p.panelId !== action.panelId ? p : { ...p, score: action.score }
              ),
            }
      )
      // If this score update targets the most-recent run, re-sync panelResults
      // so the live Panel display reflects the new score immediately.
      // Older runs do not affect the live grid, so panelResults stays untouched.
      const isLatestRun = state.runs[0]?.id === action.runId
      if (!isLatestRun) {
        return { ...state, runs: updatedRuns }
      }
      const latestRun = updatedRuns[0]
      const panelResults: Record<string, PanelResult> = {}
      for (const p of latestRun.panels) {
        panelResults[p.panelId] = p
      }
      return { ...state, runs: updatedRuns, panelResults }
    }

    case 'SET_NOTES':
      return {
        ...state,
        runs: state.runs.map(run =>
          run.id !== action.runId ? run : { ...run, notes: action.notes }
        ),
      }

    default:
      return state
  }
}

export function useLabState() {
  return useReducer(labReducer, initialState)
}
