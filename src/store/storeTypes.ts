/**
 * LOANLY Shared Application State Types & Context
 */

import { createContext } from 'react';
import type { LoanInput, UserProfile, LoanBreakdown, AffordabilityResult } from '../engine/financialEngine';
import type { HiddenCostItem, RecommendationResult, ExtractedLoanFields } from '../ai/aiLayer';
import type { DocumentXRayResult } from '../ai/documentPipeline';

export interface LoanEntry {
  id: string;
  name: string;
  input: LoanInput;
  breakdown?: LoanBreakdown;
  fitScore?: number;
  fitLabel?: string;
}

export interface ActiveLoanRecord {
  id: string;
  lenderName: string;
  productType: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  rateType: 'floating' | 'fixed';
  sanctionDate: string;
  monthsPaid: number;
  totalPrepaid: number;
}

export interface SavedComparisonRecord {
  id: string;
  title: string;
  createdAt: string;
  lenderNames: string[];
  bestLender: string;
  lowestTrueCost: number;
}

export interface RecentCalculationRecord {
  id: string;
  toolName: string;
  summary: string;
  timestamp: string;
}

export interface PlatformNotification {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  date: string;
}

export type ScanStatus = 'idle' | 'scanning' | 'extracted' | 'error';
export type FlowStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SimulatorParams {
  extraMonthlyPayment: number;
  interestRateOverride?: number;
  tenureOverride?: number;
}

export interface AppState {
  currentStep: FlowStep;
  profile: UserProfile | null;
  loans: LoanEntry[];
  selectedLoanIndex: number;

  scanStatus: ScanStatus;
  uploadedFile: File | null;
  extractedFields: ExtractedLoanFields | null;
  hiddenCosts: HiddenCostItem[];
  xrayHistory: DocumentXRayResult[];

  savedComparisons: SavedComparisonRecord[];
  activeLoans: ActiveLoanRecord[];
  recentCalculations: RecentCalculationRecord[];
  recentlyViewedProducts: string[];
  notifications: PlatformNotification[];

  affordability: AffordabilityResult | null;
  aiExplanation: string;
  recommendation: RecommendationResult | null;
  simulatorParams: SimulatorParams;

  aiAdvisorOpen: boolean;
  language: 'en' | 'hi';
  dpdpConsentGiven: boolean;
  isDemoMode: boolean;
  isLoading: boolean;
  error: string | null;
}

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
  | { type: 'ADD_XRAY_RESULT'; result: DocumentXRayResult }
  | { type: 'SAVE_COMPARISON'; item: SavedComparisonRecord }
  | { type: 'ADD_ACTIVE_LOAN'; item: ActiveLoanRecord }
  | { type: 'UPDATE_ACTIVE_LOAN'; item: ActiveLoanRecord }
  | { type: 'ADD_CALCULATION'; item: RecentCalculationRecord }
  | { type: 'TRACK_VIEWED_PRODUCT'; productId: string }
  | { type: 'SET_AFFORDABILITY'; result: AffordabilityResult }
  | { type: 'SET_AI_EXPLANATION'; text: string }
  | { type: 'SET_RECOMMENDATION'; result: RecommendationResult }
  | { type: 'SET_SIMULATOR_PARAMS'; params: Partial<SimulatorParams> }
  | { type: 'TOGGLE_AI_ADVISOR' }
  | { type: 'SET_AI_ADVISOR_OPEN'; open: boolean }
  | { type: 'SET_LANGUAGE'; language: 'en' | 'hi' }
  | { type: 'SET_DPDP_CONSENT'; given: boolean }
  | { type: 'SET_DEMO_MODE'; demo: boolean }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'RESET' };

export interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const AppContext = createContext<AppContextValue | null>(null);
