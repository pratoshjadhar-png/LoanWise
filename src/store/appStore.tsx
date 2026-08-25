/**
 * LOANLY Application State
 * React context + useReducer — clean interface for future backend swap.
 */

import React, { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { LoanInput, UserProfile, LoanBreakdown, AffordabilityResult } from '../engine/financialEngine';
import type { HiddenCostItem, RecommendationResult, ExtractedLoanFields } from '../ai/aiLayer';

// ─── State shape ──────────────────────────────────────────────────────────────

export interface LoanEntry {
  id: string;
  name: string;
  input: LoanInput;
  breakdown?: LoanBreakdown;
  fitScore?: number;
  fitLabel?: string;
}

export type ScanStatus = 'idle' | 'scanning' | 'extracted' | 'error';
export type FlowStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SimulatorParams {
  extraMonthlyPayment: number;
  interestRateOverride?: number;
  tenureOverride?: number;
}

export interface AppState {
  // Analysis flow
  currentStep: FlowStep;
  profile: UserProfile | null;
  loans: LoanEntry[];
  selectedLoanIndex: number;

  // Scanner
  scanStatus: ScanStatus;
  uploadedFile: File | null;
  extractedFields: ExtractedLoanFields | null;
  hiddenCosts: HiddenCostItem[];

  // Results
  affordability: AffordabilityResult | null;
  aiExplanation: string;
  recommendation: RecommendationResult | null;

  // Simulator
  simulatorParams: SimulatorParams;

  // UI
  aiAdvisorOpen: boolean;
  isDemoMode: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AppState = {
  currentStep: 0,
  profile: null,
  loans: [],
  selectedLoanIndex: 0,
  scanStatus: 'idle',
  uploadedFile: null,
  extractedFields: null,
  hiddenCosts: [],
  affordability: null,
  aiExplanation: '',
  recommendation: null,
  simulatorParams: { extraMonthlyPayment: 0 },
  aiAdvisorOpen: false,
  isDemoMode: false,
  isLoading: false,
  error: null,
};

// ─── Actions ──────────────────────────────────────────────────────────────────

export type AppAction =
  | { type: 'SET_STEP'; step: FlowStep }
  | { type: 'SET_CURRENT_STEP'; step: number }
  | { type: 'SET_PROFILE'; profile: UserProfile }
  | { type: 'SET_LOANS'; loans: LoanEntry[] }
  | { type: 'SET_SELECTED_LOAN'; index: number }
  | { type: 'SET_SCAN_STATUS'; status: ScanStatus }
  | { type: 'SET_UPLOADED_FILE'; file: File | null }
  | { type: 'SET_EXTRACTED_FIELDS'; fields: ExtractedLoanFields }
  | { type: 'SET_HIDDEN_COSTS'; costs: HiddenCostItem[] }
  | { type: 'SET_AFFORDABILITY'; result: AffordabilityResult }
  | { type: 'SET_AI_EXPLANATION'; text: string }
  | { type: 'SET_RECOMMENDATION'; result: RecommendationResult }
  | { type: 'SET_SIMULATOR_PARAMS'; params: Partial<SimulatorParams> }
  | { type: 'TOGGLE_AI_ADVISOR' }
  | { type: 'SET_AI_ADVISOR_OPEN'; open: boolean }
  | { type: 'SET_DEMO_MODE'; demo: boolean }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'RESET' };

// ─── Reducer ──────────────────────────────────────────────────────────────────

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, currentStep: action.step as FlowStep };
    case 'SET_CURRENT_STEP':
      return { ...state, currentStep: action.step as FlowStep };
    case 'SET_PROFILE':
      return { ...state, profile: action.profile };
    case 'SET_LOANS':
      return { ...state, loans: action.loans };
    case 'SET_SELECTED_LOAN':
      return { ...state, selectedLoanIndex: action.index };
    case 'SET_SCAN_STATUS':
      return { ...state, scanStatus: action.status };
    case 'SET_UPLOADED_FILE':
      return { ...state, uploadedFile: action.file };
    case 'SET_EXTRACTED_FIELDS':
      return { ...state, extractedFields: action.fields, scanStatus: 'extracted' };
    case 'SET_HIDDEN_COSTS':
      return { ...state, hiddenCosts: action.costs };
    case 'SET_AFFORDABILITY':
      return { ...state, affordability: action.result };
    case 'SET_AI_EXPLANATION':
      return { ...state, aiExplanation: action.text };
    case 'SET_RECOMMENDATION':
      return { ...state, recommendation: action.result };
    case 'SET_SIMULATOR_PARAMS':
      return { ...state, simulatorParams: { ...state.simulatorParams, ...action.params } };
    case 'TOGGLE_AI_ADVISOR':
      return { ...state, aiAdvisorOpen: !state.aiAdvisorOpen };
    case 'SET_AI_ADVISOR_OPEN':
      return { ...state, aiAdvisorOpen: action.open };
    case 'SET_DEMO_MODE':
      return { ...state, isDemoMode: action.demo };
    case 'SET_LOADING':
      return { ...state, isLoading: action.loading };
    case 'SET_ERROR':
      return { ...state, error: action.error };
    case 'RESET':
      return { ...initialState };
    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
