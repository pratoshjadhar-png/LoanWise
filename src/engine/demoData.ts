/**
 * LOANLY Demo Data
 * Three fictional lenders + one demo user profile.
 * Never use real bank names, logos, or claimed partnerships.
 */

import type { LoanInput, UserProfile } from './financialEngine';

export const DEMO_PROFILE: UserProfile = {
  monthlyIncome: 55000,
  existingEMI: 8000,
  monthlyExpenses: 25000,
  monthlySavings: 5000,
  employmentType: 'salaried',
  loanPurpose: 'Home Renovation',
};

export const DEMO_LOAN_AMOUNT = 500000;

export const DEMO_LENDERS: Array<{
  id: string;
  name: string;
  tagline: string;
  input: LoanInput;
}> = [
  {
    id: 'apex',
    name: 'Apex Bank',
    tagline: 'Reliable. Transparent. Yours.',
    input: {
      principal: DEMO_LOAN_AMOUNT,
      annualRate: 10.5,
      tenureMonths: 36,
      processingFee: 5000,
      gst: 900,
      insurancePremium: 0,
      otherFees: 0,
      prepaymentPenaltyPct: 2,
      foreclosurePct: 4,
    },
  },
  {
    id: 'nova',
    name: 'Nova Finance',
    tagline: 'Flexible lending, smarter futures.',
    input: {
      principal: DEMO_LOAN_AMOUNT,
      annualRate: 11.2,
      tenureMonths: 48,
      processingFee: 12000,
      gst: 2160,
      insurancePremium: 3500,
      otherFees: 1800,
      prepaymentPenaltyPct: 3,
      foreclosurePct: 5,
    },
  },
  {
    id: 'urban',
    name: 'Urban Credit',
    tagline: 'Credit for the city that never slows.',
    input: {
      principal: DEMO_LOAN_AMOUNT,
      annualRate: 10.9,
      tenureMonths: 60,
      processingFee: 7500,
      gst: 1350,
      insurancePremium: 2000,
      otherFees: 500,
      prepaymentPenaltyPct: 2.5,
      foreclosurePct: 4.5,
    },
  },
];

// Simulated extracted document fields (what the scanner "finds")
export const DEMO_EXTRACTED_FIELDS = {
  interestRate: 10.5,
  processingFee: 5000,
  tenure: 36,
  emi: 16213,
  prepaymentPenalty: '2% of outstanding',
  latePaymentCharge: '₹500 per month',
  foreclosureCharge: '4% of outstanding principal',
  insuranceMandatory: false,
};

// Hidden costs the AI flags
export const DEMO_HIDDEN_COSTS = [
  {
    id: 'foreclosure',
    label: 'FORECLOSURE CHARGE — 4%',
    detail: "You'd pay roughly ₹18,400 to close this loan early at the estimated outstanding balance.",
    severity: 'medium' as const,
  },
  {
    id: 'late-payment',
    label: 'LATE PAYMENT CHARGE — ₹500/month',
    detail: 'Any delayed EMI triggers a flat ₹500 fee that compounds if you miss a second month.',
    severity: 'low' as const,
  },
  {
    id: 'prepayment',
    label: 'PREPAYMENT PENALTY — 2% of outstanding',
    detail: 'Partial prepayments in the first 12 months attract a 2% penalty on the amount paid.',
    severity: 'medium' as const,
  },
];
