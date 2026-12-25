/**
 * LOANLY Application State Store
 * Separates reducer/provider cleanly from context/hooks to satisfy React Fast Refresh rules.
 */

import { useContext, useReducer, type ReactNode } from 'react';
import { AppContext, type AppAction, type AppState } from './storeTypes';
import { clearUserData, hasConsent, recordConsent } from '../backend/piiCompliance';
import { ragService } from '../ai/ragService';
import { DEMO_PROFILE } from '../engine/demoData';

const DEFAULT_NOTIFICATIONS = [
  {
    id: 'NOTIF-REPO-DEC2026',
    severity: 'warning' as const,
    title: 'RBI Policy Repo Hike: 6.00% (+50 bps on 4 Dec 2026)',
    detail: 'Floating-rate loans (EBLR/RLLR/BRLLR/RBLR) may silently extend tenure at your next quarterly reset unless you adjust EMI.',
    date: '2026-12-04',
  },
  {
    id: 'NOTIF-FORECLOSE-2026',
    severity: 'info' as const,
    title: 'RBI 2025 Pre-payment Directions Active (Eff. 1 Jan 2026)',
    detail: 'Zero prepayment/foreclosure penalty applies on floating-rate individual non-business loans with no lock-in.',
    date: '2026-01-01',
  },
  {
    id: 'NOTIF-PNB-FEE-EXPIRY',
    severity: 'info' as const,
    title: 'PNB Car Loan Fee Waiver Expiry Window (31 Dec 2026)',
    detail: 'Promotional car-loan processing-fee waiver noted until 31 Dec 2026 requires fresh bank verification.',
    date: '2026-12-25',
  },
];

const DEFAULT_ACTIVE_LOANS = [
  {
    id: 'ACT-DEMO-1',
    lenderName: 'Apex Bank (Sample Home Renovation Loan)',
    productType: 'Personal / Home Improvement',
    principal: 500000,
    annualRate: 10.5,
    tenureMonths: 36,
    rateType: 'floating' as const,
    sanctionDate: '2026-06-15',
    monthsPaid: 6,
    totalPrepaid: 0,
  },
];

const initialState: AppState = {
  currentStep: 0,
  profile: DEMO_PROFILE,
  loans: [],
  selectedLoanIndex: 0,
  scanStatus: 'idle',
  uploadedFile: null,
  extractedFields: null,
  hiddenCosts: [],
  xrayHistory: [],
  savedComparisons: [],
  activeLoans: DEFAULT_ACTIVE_LOANS,
  recentCalculations: [],
  recentlyViewedProducts: ['indian-bank-home', 'hdfc-home', 'indian-bank-pl'],
  notifications: DEFAULT_NOTIFICATIONS,
  affordability: null,
  aiExplanation: '',
  recommendation: null,
  simulatorParams: { extraMonthlyPayment: 0 },
  aiAdvisorOpen: false,
  language: 'en',
  dpdpConsentGiven: typeof window !== 'undefined' ? hasConsent('local_user', 'loan_extraction') : false,
  isDemoMode: false,
  isLoading: false,
  error: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_STEP':
    case 'SET_CURRENT_STEP':
      return { ...state, currentStep: action.step as AppState['currentStep'] };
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
    case 'ADD_XRAY_RESULT':
      return { ...state, xrayHistory: [action.result, ...state.xrayHistory].slice(0, 10) };
    case 'SAVE_COMPARISON':
      return { ...state, savedComparisons: [action.item, ...state.savedComparisons].slice(0, 15) };
    case 'ADD_ACTIVE_LOAN':
      return { ...state, activeLoans: [action.item, ...state.activeLoans] };
    case 'UPDATE_ACTIVE_LOAN':
      return {
        ...state,
        activeLoans: state.activeLoans.map((l) => (l.id === action.item.id ? action.item : l)),
      };
    case 'ADD_CALCULATION':
      return { ...state, recentCalculations: [action.item, ...state.recentCalculations].slice(0, 12) };
    case 'TRACK_VIEWED_PRODUCT':
      return {
        ...state,
        recentlyViewedProducts: [
          action.productId,
          ...state.recentlyViewedProducts.filter((id) => id !== action.productId),
        ].slice(0, 8),
      };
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
    case 'SET_LANGUAGE':
      return { ...state, language: action.language };
    case 'SET_DPDP_CONSENT':
      if (action.given) recordConsent('local_user', 'loan_extraction');
      return { ...state, dpdpConsentGiven: action.given };
    case 'SET_DEMO_MODE':
      return { ...state, isDemoMode: action.demo };
    case 'SET_LOADING':
      return { ...state, isLoading: action.loading };
    case 'SET_ERROR':
      return { ...state, error: action.error };
    case 'RESET':
      clearUserData('local_user');
      ragService.clearSessionDocuments();
      return { ...initialState, dpdpConsentGiven: false };
    default:
      return state;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
