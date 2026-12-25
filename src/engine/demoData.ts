/**
 * LOANLY Demo Data (Corrected per Dec 2026 Research Dossier Section 9 & 10)
 * Uses fictional lenders ONLY (Apex Bank, Nova Finance, Urban Credit).
 * Real bank benchmarks belong exclusively in the Market Reference view.
 *
 * Corrections applied:
 * - Exact EMI & total interest verified against formula (₹5L @ 10.5% / 36m = ₹16,251 EMI, ₹5,85,044 repaid).
 * - Apex Bank is a 2026 floating-rate loan with 0% foreclosure/prepayment per RBI 2025 Directions.
 * - Nova Finance is a fixed-rate loan with a disclosed 4% foreclosure fee (KFS disclosed = true).
 */

import type { LoanInput, UserProfile } from './financialEngine';
import { calculateLoanBreakdown } from './financialEngine';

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
    tagline: 'Floating EBLR-linked • Zero foreclosure under RBI 2025 Directions.',
    input: {
      principal: DEMO_LOAN_AMOUNT,
      annualRate: 10.5,
      tenureMonths: 36,
      processingFee: 5000,
      gst: 900,
      insurancePremium: 0,
      otherFees: 0,
      prepaymentPenaltyPct: 0,
      foreclosurePct: 0,
      rateType: 'floating',
      benchmark: 'EBLR',
      spreadPct: 4.5,
      resetFrequencyMonths: 3,
      sanctionDate: '2026-12-15',
      disclosedInKfs: true,
      borrowerType: 'individual_non_business',
      product: 'personal',
    },
  },
  {
    id: 'nova',
    name: 'Nova Finance',
    tagline: 'Fixed-rate offer • Lower EMI, higher total cost & KFS-disclosed foreclosure.',
    input: {
      principal: DEMO_LOAN_AMOUNT,
      annualRate: 11.2,
      tenureMonths: 48,
      processingFee: 12000,
      gst: 2160,
      insurancePremium: 0,
      otherFees: 0,
      prepaymentPenaltyPct: 2,
      foreclosurePct: 4,
      rateType: 'fixed',
      benchmark: 'none',
      sanctionDate: '2026-12-15',
      disclosedInKfs: true,
      borrowerType: 'individual_non_business',
      product: 'personal',
    },
  },
  {
    id: 'urban',
    name: 'Urban Credit',
    tagline: 'Long-tenure floating loan • Lowest EMI, highest lifetime interest.',
    input: {
      principal: DEMO_LOAN_AMOUNT,
      annualRate: 10.9,
      tenureMonths: 60,
      processingFee: 7500,
      gst: 1350,
      insurancePremium: 0,
      otherFees: 0,
      prepaymentPenaltyPct: 0,
      foreclosurePct: 0,
      rateType: 'floating',
      benchmark: 'RLLR',
      spreadPct: 2.05,
      resetFrequencyMonths: 3,
      sanctionDate: '2026-12-15',
      disclosedInKfs: true,
      borrowerType: 'individual_non_business',
      product: 'personal',
    },
  },
];

const apexComputed = calculateLoanBreakdown(DEMO_LENDERS[0].input);

// Simulated extracted document fields (verified against exact EMI formula)
export const DEMO_EXTRACTED_FIELDS = {
  interestRate: 10.5,
  processingFee: 5000,
  tenure: 36,
  emi: apexComputed.emi, // 16251 (exact formula)
  rateType: 'floating' as const,
  prepaymentPenalty: '0% (RBI 2025 Floating Individual Rule)',
  latePaymentCharge: '₹500 flat penal charge (non-compounding)',
  foreclosureCharge: '0% (Floating Individual Rule)',
  insuranceMandatory: false,
  disclosedAprPct: apexComputed.nominalAprPct,
};

export const DEMO_HIDDEN_COSTS = [
  {
    id: 'nova-foreclosure',
    label: 'FIXED LOAN FORECLOSURE — 4% (Disclosed in KFS)',
    detail:
      'Applies only on fixed-rate offers when disclosed in the KFS. Floating-rate individual loans sanctioned from 1 Jan 2026 carry mandatory 0% foreclosure fees.',
    severity: 'medium' as const,
  },
  {
    id: 'late-payment',
    label: 'LATE PAYMENT CHARGE — ₹500/month flat',
    detail: 'Per RBI Penal Charges Circular (effective Jan 2024), delayed EMIs may only attract flat penal charges, never compounding penal interest.',
    severity: 'low' as const,
  },
  {
    id: 'repo-reset',
    label: 'FLOATING RESET RISK — Repo 6.00% (Dec 2026)',
    detail: 'After the 4 Dec 2026 +50 bps repo hike, a floating loan may silently extend tenure at reset unless you opt to step up EMI.',
    severity: 'medium' as const,
  },
];
