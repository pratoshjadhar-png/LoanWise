/**
 * LOANLY / LoanWise Deterministic Financial Engine
 * Zero dependency on AI/LLM layer — every rupee, APR, XIRR, amortization,
 * rate-shock, prepayment, moratorium, and LTV calculation is deterministic and unit-tested.
 */

export type RateType = 'floating' | 'fixed' | 'hybrid';
export type BenchmarkType = 'EBLR' | 'RLLR' | 'BRLLR' | 'RBLR' | 'MCLR_1Y' | 'MCLR_2Y' | 'repo' | 'none';
export type BorrowerPurpose = 'individual_non_business' | 'individual_business' | 'mse' | 'corporate';

export interface LoanInput {
  principal: number;             // ₹
  annualRate: number;            // % p.a., e.g. 10.5
  tenureMonths: number;          // e.g. 36
  processingFee: number;         // ₹
  gst: number;                   // ₹ (18% GST on processing & eligible fees)
  insurancePremium?: number;     // ₹
  otherFees?: number;            // ₹ (documentation, valuation, CERSAI, stamp duty)
  prepaymentPenaltyPct?: number; // % of outstanding
  foreclosurePct?: number;       // % of outstanding
  rateType?: RateType;           // 'floating' | 'fixed' | 'hybrid'
  benchmark?: BenchmarkType;
  spreadPct?: number;
  resetFrequencyMonths?: number;
  sanctionDate?: string;         // YYYY-MM-DD
  disclosedInKfs?: boolean;
  borrowerType?: BorrowerPurpose;
  lenderType?: 'public' | 'private' | 'nbfc' | 'hfc' | 'sfb';
  product?: 'home' | 'personal' | 'car' | 'education' | 'gold' | 'lap' | 'business';
}

export interface APRResult {
  nominalAnnualAprPct: number;   // monthly IRR * 12 (rounded 2 dp)
  effectiveAnnualAprPct: number; // ((1 + monthly IRR)^12 - 1) * 100 (rounded 2 dp)
  monthlyIrrPct: number;
  netDisbursed: number;
  upfrontFeesTotal: number;
}

export interface LoanBreakdown {
  principal: number;
  emi: number;
  totalRepayment: number;
  totalInterest: number;
  processingFee: number;
  gst: number;
  insurancePremium: number;
  otherFees: number;
  netDisbursed: number;
  nominalAprPct: number;
  effectiveAprPct: number;
  trueCost: number;              // totalRepayment + upfront fees (principal + interest + all fees)
  costAbovePrincipal: number;    // trueCost - principal
}

export interface UserProfile {
  monthlyIncome: number;         // ₹
  existingEMI: number;           // ₹ total existing monthly EMI
  monthlyExpenses: number;       // ₹ essential (rent, food, utilities)
  monthlySavings: number;        // ₹
  employmentType: 'salaried' | 'self-employed' | 'business' | 'business-owner' | 'freelancer' | 'other';
  loanPurpose: string;
}

export interface AffordabilityResult {
  score: number;                 // 0–100 (internal estimate, NOT a regulated credit score)
  label: 'COMFORTABLE' | 'MANAGEABLE' | 'RISKY' | 'UNSUSTAINABLE';
  color: 'risk-low' | 'risk-mid' | 'risk-high' | 'risk-high-2';
  newEMI: number;
  remainingCash: number;         // after all obligations + essential expenses
  debtToIncomeRatio: number;     // (existingEMI + newEMI) / income (FOIR-style internal ratio)
  details: {
    income: number;
    existingEMI: number;
    newEMI: number;
    expenses: number;
    remainingCash: number;
  };
}

export interface LoanlyFitScore {
  score: number;                 // 0–100 (internal prototype score)
  label: string;
  trafficLight: 'GREEN' | 'AMBER' | 'RED';
  breakdown: {
    totalCostScore: number;      // out of 35
    affordabilityScore: number;  // out of 30
    flexibilityScore: number;    // out of 15
    feesScore: number;           // out of 10
    riskTransparencyScore: number; // out of 10
    // Backwards-compatible aliases
    interestWeight: number;
    feeWeight: number;
    tenureWeight: number;
    affordabilityWeight: number;
  };
  rationales: string[];
}

export interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface SimulatorInput {
  loanInput: LoanInput;
  profile: UserProfile;
  extraMonthlyPayment?: number;
  rateOverride?: number;
  tenureOverride?: number;
}

export interface SimulatorResult {
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  payoffMonths: number;
  trueCost: number;
  affordability: AffordabilityResult;
  interestSaved?: number;
  monthsSaved?: number;
}

export interface RefinanceInput {
  existingPrincipal: number;
  existingRate: number;
  remainingTenureMonths: number;
  newRate: number;
  newTenureMonths: number;
  switchingCosts: number;        // new lender processing fee + GST + legal/MODT/valuation + any legal foreclosure fee
  existingRateType?: RateType;
  existingSanctionDate?: string;
  foreclosurePctIfFixed?: number;
  disclosedInKfs?: boolean;
}

export interface RefinanceResult {
  currentMonthlyEMI: number;
  newMonthlyEMI: number;
  currentRemainingInterest: number;
  newTotalInterest: number;
  grossInterestSaved: number;
  effectiveSwitchingCosts: number;
  foreclosureFeeApplied: number;
  netLifetimeSavings: number;
  breakEvenMonths: number;
  isViable: boolean;
  recommendation: string;
}

export interface RateShockImpact {
  outstandingAfterElapsed: number;
  remainingOriginalMonths: number;
  originalEmi: number;
  newRatePct: number;
  rateDeltaBps: number;
  // Option A: Hold EMI constant -> silent tenure extension
  extendedRemainingMonths: number;
  addedMonths: number;
  negativeAmortization: boolean;
  extraInterestIfTenureExtends: number;
  // Option B: Hold tenure constant -> EMI increase
  newEmiIfTenureHeld: number;
  emiDeltaIfTenureHeld: number;
  extraInterestIfEmiRises: number;
}

export interface RateShockStressRow {
  shockBps: number;
  stressedRatePct: number;
  stressedEmi: number;
  emiIncrease: number;
  affordability: AffordabilityResult;
}

export interface ForeclosureCheckResult {
  legalFeeAllowed: boolean;
  legalMaxPct: number;
  quotedPct: number;
  quotedFeeInr: number;
  allowableFeeInr: number;
  violationDetected: boolean;
  severity: 'none' | 'warning' | 'critical';
  explanation: string;
  ruleCitation: string;
}

export interface PrepaymentSimulationResult {
  baselineMonths: number;
  baselineTotalInterest: number;
  newMonths: number;
  newEmi: number;
  newTotalInterest: number;
  interestSaved: number;
  monthsSaved: number;
  foreclosureOrPrepayFeeApplied: number;
  netSavingsAfterFee: number;
  schedule: AmortizationRow[];
}

export interface EducationMoratoriumResult {
  principal: number;
  moratoriumMonths: number;
  simpleInterestAccrued: number;
  capitalizedPrincipalWithoutServicing: number;
  emiWithoutServicing: number;
  totalInterestWithoutServicing: number;
  emiWithServicing: number;
  totalInterestWithServicing: number;
  totalCostSavedByServicing: number;
}

export interface GoldLoanLTVResult {
  goldValueInr: number;
  requestedLoanInr: number;
  applicableMaxLtvPct: number;
  maxEligibleLoanInr: number;
  currentLtvPct: number;
  isWithinRbiCap: boolean;
  bulletAccruedInterestInr: number;
  maturityTotalExposureInr: number;
  maturityLtvPct: number;
  goldPriceDropBufferPct: number;
  auctionRiskLevel: 'LOW' | 'ELEVATED' | 'HIGH';
  ruleCitation: string;
}

export interface LifeEventInput {
  baseLoan: LoanInput;
  profile: UserProfile;
  incomeChangePct: number;        // e.g. -100 (job loss), -20 (pay cut), 0
  rateShockBps: number;           // e.g. +50, +100, +200
  emergencyExpenseInr: number;    // sudden one-time outflow / emergency debt
  extraMonthlyPrepayInr: number;  // positive accelerates payoff
  lumpSumPrepayInr: number;       // one-time prepayment now
  keepEmiConstantOnHike: boolean; // simulates silent tenure extension vs EMI bump
}

export interface LifeEventResult {
  stressedIncome: number;
  stressedRatePct: number;
  newEmi: number;
  newPayoffMonths: number;
  addedOrSavedMonths: number;
  negativeAmortization: boolean;
  monthlyCashAfterShock: number;
  monthsOfBufferIfJobLoss: number;
  affordability: AffordabilityResult;
  totalInterest: number;
  interestDeltaVsBaseline: number;
  mitigations: string[];
  timelineComparison: Array<{
    month: number;
    baselineBalance: number;
    stressedBalance: number;
  }>;
}

// ─── Lender Red Flag Catalog (Updated for RBI 2024–2026 Directions) ──────────

export interface RedFlagItem {
  id: string;
  title: string;
  category: 'FEE_STRUCTURE' | 'FORECLOSURE_RULE' | 'INSURANCE_BUNDLING' | 'PENAL_INTEREST' | 'RATE_BENCHMARK' | 'KFS_COMPLIANCE';
  severity: 'low' | 'medium' | 'high';
  plainDescription: string;
  ruleCitation: string;
  actionScript: string;
}

export const LENDER_RED_FLAG_LIBRARY: RedFlagItem[] = [
  {
    id: 'RF-01',
    title: 'Foreclosure / Prepayment Charge on Floating-Rate Retail Loan',
    category: 'FORECLOSURE_RULE',
    severity: 'high',
    plainDescription:
      'Lender lists a 2%–5% penalty for early closure or part-prepayment on a floating-rate loan to an individual borrower.',
    ruleCitation:
      'RBI Pre-payment Charges on Loans Directions, 2025 (effective 1 Jan 2026; building on 2012/2014 norms) prohibit prepayment/foreclosure fees on floating-rate non-business individual loans with zero lock-in.',
    actionScript:
      'Request removal in writing: "Under RBI Pre-payment Charges Directions, floating-rate loans to individuals carry 0% foreclosure/prepayment charges with no lock-in. Please issue a revised KFS."',
  },
  {
    id: 'RF-02',
    title: 'Bundled Credit-Life / Loan Shield Insurance Financed into Principal',
    category: 'INSURANCE_BUNDLING',
    severity: 'high',
    plainDescription:
      'Insurance premium is added to the sanctioned loan principal, compounding interest on the premium and inflating APR.',
    ruleCitation:
      'RBI KFS Directions (Apr 2024) require all third-party charges including insurance to be itemized in the APR; IRDAI/RBI guidelines prohibit forced bundling as a sanction condition.',
    actionScript:
      'Tell the credit officer: "Insurance is voluntary. Please remove the bundled credit-shield policy from the loan principal and reissue the Key Fact Statement."',
  },
  {
    id: 'RF-03',
    title: 'Compounding Penal Interest on Overdue EMIs',
    category: 'PENAL_INTEREST',
    severity: 'high',
    plainDescription:
      'Contract charges penal interest added onto the loan interest rate or compounded on overdue amounts instead of flat penal charges.',
    ruleCitation:
      'RBI Fair Lending Practice — Penal Charges (18 Aug 2023, effective 1 Jan 2024) prohibits penal interest and prohibits compounding penal charges.',
    actionScript:
      'Escalate if non-compliant: "Per RBI Penal Charges circular effective Jan 2024, delayed-payment charges must be flat penal charges without capitalization or compounding."',
  },
  {
    id: 'RF-04',
    title: 'Silent Tenure Extension Without Reset Choice',
    category: 'RATE_BENCHMARK',
    severity: 'medium',
    plainDescription:
      'When repo/benchmark rises (such as Dec 2026 repo move to 6.00%), keeping EMI unchanged silently extends remaining months and adds lifetime interest.',
    ruleCitation:
      'RBI Reset of Floating Interest Rate Circular (updated Oct 2025) requires lenders to disclose reset impact and offer a choice of higher EMI, longer tenure, or both.',
    actionScript:
      'Email lender at reset: "Please share my post-reset amortization options showing the exact EMI increase vs tenure extension, and apply a part-prepayment if needed."',
  },
  {
    id: 'RF-05',
    title: 'Fee Omitted from KFS or Discrepancy vs KFS APR',
    category: 'KFS_COMPLIANCE',
    severity: 'high',
    plainDescription:
      'A documentation, valuation, or processing fee appears in the sanction letter or deduction sheet but is missing or understated in the KFS APR.',
    ruleCitation:
      'RBI KFS Directions mandate a 3+ working-day valid KFS disclosing all charges inside APR; any fee omitted from KFS cannot be charged without explicit borrower consent.',
    actionScript:
      'Quote KFS rule: "This charge is not itemized in my Key Fact Statement APR table. Please waive it or provide an updated KFS before execution."',
  },
  {
    id: 'RF-06',
    title: 'High Upfront Percentage Fee + 18% GST Reducing Net Disbursal',
    category: 'FEE_STRUCTURE',
    severity: 'medium',
    plainDescription:
      'Processing fees of 1.5%–5% plus 18% GST are deducted upfront from disbursal while interest accrues on the full gross principal.',
    ruleCitation:
      'RBI KFS APR calculation requires net disbursed amount (gross minus upfront fees/GST) to reflect the true IRR-based cost of credit.',
    actionScript:
      'Negotiate fee cap: "Peer lenders cap processing fees at a flat amount (e.g., ₹1,000–₹6,500 + GST). Can you waive or cap the percentage fee?"',
  },
];

// ─── Core Formulas ───────────────────────────────────────────────────────────

export function calculateRawEMI(principal: number, annualRate: number, tenureMonths: number): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRate <= 0) return principal / tenureMonths;
  const r = annualRate / 12 / 100;
  const n = tenureMonths;
  const factor = Math.pow(1 + r, n);
  const emi = (principal * r * factor) / (factor - 1);
  return Number.isNaN(emi) || !Number.isFinite(emi) ? 0 : emi;
}

export function calculateEMI(principal: number, annualRate: number, tenureMonths: number): number {
  return Math.round(calculateRawEMI(principal, annualRate, tenureMonths));
}

/**
 * Computes monthly IRR -> Nominal Annual APR (r_m * 12) and Effective Annual APR ((1+r_m)^12 - 1).
 * Uses net disbursed amount (principal - upfront fees) against the monthly EMI stream, matching RBI KFS methodology.
 */
export function calculateAPR(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  upfrontFeesTotal: number
): APRResult {
  const safePrincipal = Math.max(0, principal);
  const safeFees = Math.max(0, upfrontFeesTotal);
  const netDisbursed = Math.max(0, safePrincipal - safeFees);
  if (safePrincipal <= 0 || tenureMonths <= 0 || netDisbursed <= 0) {
    return {
      nominalAnnualAprPct: 0,
      effectiveAnnualAprPct: 0,
      monthlyIrrPct: 0,
      netDisbursed,
      upfrontFeesTotal: safeFees,
    };
  }

  const rawEmi = calculateRawEMI(safePrincipal, annualRate, tenureMonths);
  if (safeFees === 0) {
    const rm = annualRate / 12 / 100;
    return {
      nominalAnnualAprPct: Number(annualRate.toFixed(2)),
      effectiveAnnualAprPct: Number(((Math.pow(1 + rm, 12) - 1) * 100).toFixed(2)),
      monthlyIrrPct: Number((rm * 100).toFixed(4)),
      netDisbursed,
      upfrontFeesTotal: 0,
    };
  }

  // Solve f(r) = sum_{t=1..n} rawEmi / (1+r)^t - netDisbursed = 0
  const pvAtRate = (r: number): number => {
    if (r === 0) return rawEmi * tenureMonths;
    return rawEmi * ((1 - Math.pow(1 + r, -tenureMonths)) / r);
  };

  let low = 0.000001;
  let high = 0.25; // up to 300% nominal p.a.
  while (pvAtRate(high) > netDisbursed && high < 5) {
    high *= 2;
  }

  let mid = (low + high) / 2;
  for (let i = 0; i < 80; i++) {
    mid = (low + high) / 2;
    const pv = pvAtRate(mid);
    if (Math.abs(pv - netDisbursed) < 1e-7) break;
    if (pv > netDisbursed) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const nominalAnnualAprPct = Number((mid * 12 * 100).toFixed(2));
  const effectiveAnnualAprPct = Number(((Math.pow(1 + mid, 12) - 1) * 100).toFixed(2));

  return {
    nominalAnnualAprPct,
    effectiveAnnualAprPct,
    monthlyIrrPct: Number((mid * 100).toFixed(4)),
    netDisbursed,
    upfrontFeesTotal: safeFees,
  };
}

/**
 * Computes annualized XIRR for irregular dated cash flows (amount < 0 = outflow, amount > 0 = inflow).
 */
export function calculateXIRR(cashFlows: Array<{ amount: number; date: Date }>): number {
  if (cashFlows.length < 2) return 0;
  const sorted = [...cashFlows].sort((a, b) => a.date.getTime() - b.date.getTime());
  const t0 = sorted[0].date.getTime();
  const MS_PER_YEAR = 365 * 24 * 60 * 60 * 1000;

  const npv = (rate: number): number =>
    sorted.reduce((sum, cf) => {
      const years = (cf.date.getTime() - t0) / MS_PER_YEAR;
      return sum + cf.amount / Math.pow(1 + rate, years);
    }, 0);

  let low = -0.95;
  let high = 5.0;
  const fLow = npv(low);
  const fHigh = npv(high);
  if (fLow * fHigh > 0) return 0;

  let mid = 0.1;
  for (let i = 0; i < 80; i++) {
    mid = (low + high) / 2;
    const val = npv(mid);
    if (Math.abs(val) < 1e-6) break;
    if (val * fLow < 0) {
      high = mid;
    } else {
      low = mid;
    }
  }

  return Number((mid * 100).toFixed(2));
}

export function calculateLoanBreakdown(input: LoanInput): LoanBreakdown {
  const {
    principal,
    annualRate,
    tenureMonths,
    processingFee,
    gst,
    insurancePremium = 0,
    otherFees = 0,
  } = input;

  const rawEmi = calculateRawEMI(principal, annualRate, tenureMonths);
  const emi = Math.round(rawEmi);
  const totalRepayment = Math.round(rawEmi * tenureMonths);
  const totalInterest = Math.max(0, totalRepayment - principal);
  const totalFees = processingFee + gst + insurancePremium + otherFees;
  const trueCost = totalRepayment + totalFees;
  const costAbovePrincipal = Math.max(0, trueCost - principal);
  const apr = calculateAPR(principal, annualRate, tenureMonths, totalFees);

  return {
    principal,
    emi,
    totalRepayment,
    totalInterest,
    processingFee,
    gst,
    insurancePremium,
    otherFees,
    netDisbursed: apr.netDisbursed,
    nominalAprPct: apr.nominalAnnualAprPct,
    effectiveAprPct: apr.effectiveAnnualAprPct,
    trueCost,
    costAbovePrincipal,
  };
}

// ─── Rate-Hike Silent Tenure Extension (Section 1 & Section 9) ────────────────

export function calculateRateShockAndTenureExtension(params: {
  principal: number;
  initialRatePct: number;
  initialTenureMonths: number;
  elapsedMonths: number;
  newRatePct: number;
}): RateShockImpact {
  const { principal, initialRatePct, initialTenureMonths, elapsedMonths, newRatePct } = params;
  const rawOriginalEmi = calculateRawEMI(principal, initialRatePct, initialTenureMonths);
  const originalEmi = Math.round(rawOriginalEmi);
  const rOld = initialRatePct / 1200;

  let balance = principal;
  const safeElapsed = Math.max(0, Math.min(elapsedMonths, initialTenureMonths));
  for (let m = 1; m <= safeElapsed; m++) {
    const interest = balance * rOld;
    const principalPaid = rawOriginalEmi - interest;
    balance = Math.max(0, balance - principalPaid);
  }

  const outstandingAfterElapsed = Math.round(balance);
  const remainingOriginalMonths = Math.max(1, initialTenureMonths - safeElapsed);
  const rNew = newRatePct / 1200;
  const rateDeltaBps = Math.round((newRatePct - initialRatePct) * 100);

  // Baseline remaining interest at old rate
  const baselineRemainingInterest = Math.max(0, rawOriginalEmi * remainingOriginalMonths - balance);

  // Option A: Hold EMI constant
  let extendedRemainingMonths = remainingOriginalMonths;
  let negativeAmortization = false;
  let extraInterestIfTenureExtends = 0;

  if (rNew <= 0) {
    extendedRemainingMonths = Math.round(balance / rawOriginalEmi);
  } else if (balance * rNew >= rawOriginalEmi) {
    negativeAmortization = true;
    extendedRemainingMonths = 999;
    extraInterestIfTenureExtends = Math.round(balance * 2);
  } else {
    const exactNewMonths = -Math.log(1 - (balance * rNew) / rawOriginalEmi) / Math.log(1 + rNew);
    extendedRemainingMonths = Math.round(exactNewMonths);
    const totalPaidExtended = rawOriginalEmi * exactNewMonths;
    const newRemainingInterest = Math.max(0, totalPaidExtended - balance);
    extraInterestIfTenureExtends = Math.round(newRemainingInterest - baselineRemainingInterest);
  }

  // Option B: Hold tenure constant
  const rawNewEmi = calculateRawEMI(balance, newRatePct, remainingOriginalMonths);
  const newEmiIfTenureHeld = Math.round(rawNewEmi);
  const emiDeltaIfTenureHeld = newEmiIfTenureHeld - originalEmi;
  const totalInterestHeldTenure = Math.max(0, rawNewEmi * remainingOriginalMonths - balance);
  const extraInterestIfEmiRises = Math.round(totalInterestHeldTenure - baselineRemainingInterest);

  return {
    outstandingAfterElapsed,
    remainingOriginalMonths,
    originalEmi,
    newRatePct,
    rateDeltaBps,
    extendedRemainingMonths,
    addedMonths: negativeAmortization ? 999 : extendedRemainingMonths - remainingOriginalMonths,
    negativeAmortization,
    extraInterestIfTenureExtends,
    newEmiIfTenureHeld,
    emiDeltaIfTenureHeld,
    extraInterestIfEmiRises,
  };
}

// ─── Foreclosure Rule Verification (RBI Directions 2025, eff. 1 Jan 2026) ────

export function evaluateForeclosureLegality(params: {
  rateType: RateType;
  borrowerType?: BorrowerPurpose;
  sanctionDate?: string;
  foreclosurePct?: number;
  disclosedInKfs?: boolean;
  outstandingPrincipal?: number;
}): ForeclosureCheckResult {
  const {
    rateType,
    borrowerType = 'individual_non_business',
    sanctionDate = '2026-06-01',
    foreclosurePct = 0,
    disclosedInKfs = false,
    outstandingPrincipal = 0,
  } = params;

  const quotedPct = Math.max(0, foreclosurePct);
  const quotedFeeInr = Math.round((outstandingPrincipal * quotedPct) / 100);

  if (rateType === 'floating' && borrowerType === 'individual_non_business') {
    const violation = quotedPct > 0;
    return {
      legalFeeAllowed: false,
      legalMaxPct: 0,
      quotedPct,
      quotedFeeInr,
      allowableFeeInr: 0,
      violationDetected: violation,
      severity: violation ? 'critical' : 'none',
      explanation: violation
        ? `Potential RBI Rule Violation: Lender quotes ${quotedPct}% foreclosure fee on a floating-rate individual non-business loan (${sanctionDate}). Allowable charge is 0%.`
        : 'Compliant: 0% foreclosure/prepayment penalty on floating-rate non-business individual loan.',
      ruleCitation: 'RBI Pre-payment Charges on Loans Directions, 2025 (effective 1 Jan 2026)',
    };
  }

  if (rateType === 'fixed') {
    const missingKfs = quotedPct > 0 && !disclosedInKfs;
    return {
      legalFeeAllowed: disclosedInKfs,
      legalMaxPct: disclosedInKfs ? quotedPct : 0,
      quotedPct,
      quotedFeeInr,
      allowableFeeInr: disclosedInKfs ? quotedFeeInr : 0,
      violationDetected: missingKfs,
      severity: missingKfs ? 'critical' : quotedPct > 0 ? 'warning' : 'none',
      explanation: missingKfs
        ? `Fixed-rate loan carries a ${quotedPct}% foreclosure charge that is NOT confirmed as disclosed in the KFS. Unlisted fees cannot be charged without explicit consent.`
        : quotedPct > 0
          ? `Fixed-rate loan carries a ${quotedPct}% (${formatINR(quotedFeeInr)}) foreclosure charge disclosed in KFS. RBI zero-fee mandate covers floating individual loans, not fixed loans.`
          : 'Zero foreclosure charge disclosed for this fixed-rate loan.',
      ruleCitation: 'RBI Pre-payment Charges Directions, 2025 & KFS Directions',
    };
  }

  return {
    legalFeeAllowed: disclosedInKfs,
    legalMaxPct: disclosedInKfs ? quotedPct : 0,
    quotedPct,
    quotedFeeInr,
    allowableFeeInr: disclosedInKfs ? quotedFeeInr : 0,
    violationDetected: quotedPct > 0 && !disclosedInKfs,
    severity: quotedPct > 0 ? 'warning' : 'none',
    explanation: `Hybrid/business loan foreclosure terms (${quotedPct}%) must be verified against the KFS and MSE applicability conditions.`,
    ruleCitation: 'RBI Pre-payment Charges on Loans Directions, 2025',
  };
}

// ─── Prepayment Simulation (Extra Monthly + Lump Sum) ─────────────────────────

export function calculatePrepaymentImpact(params: {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  extraMonthlyPayment?: number;
  lumpSumPrepayment?: number;
  lumpSumAtMonth?: number;
  mode?: 'reduce_tenure' | 'reduce_emi';
  rateType?: RateType;
  borrowerType?: BorrowerPurpose;
  prepaymentPenaltyPct?: number;
  disclosedInKfs?: boolean;
}): PrepaymentSimulationResult {
  const {
    principal,
    annualRate,
    tenureMonths,
    extraMonthlyPayment = 0,
    lumpSumPrepayment = 0,
    lumpSumAtMonth = 12,
    mode = 'reduce_tenure',
    rateType = 'floating',
    borrowerType = 'individual_non_business',
    prepaymentPenaltyPct = 0,
    disclosedInKfs = true,
  } = params;

  const baseRawEmi = calculateRawEMI(principal, annualRate, tenureMonths);
  const baselineTotalInterest = Math.max(0, Math.round(baseRawEmi * tenureMonths - principal));

  // RBI 2025 prepayment charge check
  const prepayLegal = evaluateForeclosureLegality({
    rateType,
    borrowerType,
    foreclosurePct: prepaymentPenaltyPct,
    disclosedInKfs,
    outstandingPrincipal: lumpSumPrepayment,
  });
  const penaltyPct = prepayLegal.legalFeeAllowed ? prepaymentPenaltyPct : 0;

  const r = annualRate / 1200;
  let balance = principal;
  let month = 0;
  let totalInterest = 0;
  let currentEmi = baseRawEmi;
  let penaltyPaid = 0;
  const schedule: AmortizationRow[] = [];

  while (balance > 0.5 && month < 600) {
    month++;
    const interest = balance * r;
    totalInterest += interest;

    let scheduledEmi = currentEmi + extraMonthlyPayment;
    if (scheduledEmi > balance + interest) {
      scheduledEmi = balance + interest;
    }

    const principalPaid = Math.max(0, scheduledEmi - interest);
    balance = Math.max(0, balance - principalPaid);

    // Apply lump sum at target month
    if (lumpSumPrepayment > 0 && month === lumpSumAtMonth && balance > 0) {
      const appliedLump = Math.min(balance, lumpSumPrepayment);
      penaltyPaid += Math.round((appliedLump * penaltyPct) / 100);
      balance = Math.max(0, balance - appliedLump);
      if (mode === 'reduce_emi' && balance > 0 && month < tenureMonths) {
        currentEmi = calculateRawEMI(balance, annualRate, tenureMonths - month);
      }
    }

    schedule.push({
      month,
      emi: Math.round(scheduledEmi),
      principal: Math.round(principalPaid),
      interest: Math.round(interest),
      balance: Math.round(balance),
    });
  }

  const roundedInterest = Math.round(totalInterest);
  const interestSaved = Math.max(0, baselineTotalInterest - roundedInterest);
  const monthsSaved = Math.max(0, tenureMonths - month);

  return {
    baselineMonths: tenureMonths,
    baselineTotalInterest,
    newMonths: month,
    newEmi: Math.round(currentEmi),
    newTotalInterest: roundedInterest,
    interestSaved,
    monthsSaved,
    foreclosureOrPrepayFeeApplied: penaltyPaid,
    netSavingsAfterFee: interestSaved - penaltyPaid,
    schedule,
  };
}

// ─── Education Loan Moratorium Calculator (Section 3.4 & 7.10) ───────────────

export function calculateEducationMoratorium(params: {
  principal: number;
  annualRatePct: number;
  courseMonths: number;
  graceMonths?: number;
  repaymentMonths: number;
}): EducationMoratoriumResult {
  const { principal, annualRatePct, courseMonths, graceMonths = 12, repaymentMonths } = params;
  const moratoriumMonths = Math.max(0, courseMonths + graceMonths);
  const simpleInterestAccrued = Math.round(principal * (annualRatePct / 100) * (moratoriumMonths / 12));
  const capitalizedPrincipalWithoutServicing = principal + simpleInterestAccrued;

  const rawEmiNoService = calculateRawEMI(capitalizedPrincipalWithoutServicing, annualRatePct, repaymentMonths);
  const emiWithoutServicing = Math.round(rawEmiNoService);
  const totalInterestWithoutServicing =
    simpleInterestAccrued + Math.max(0, Math.round(rawEmiNoService * repaymentMonths - capitalizedPrincipalWithoutServicing));

  const rawEmiWithService = calculateRawEMI(principal, annualRatePct, repaymentMonths);
  const emiWithServicing = Math.round(rawEmiWithService);
  const totalInterestWithServicing =
    simpleInterestAccrued + Math.max(0, Math.round(rawEmiWithService * repaymentMonths - principal));

  return {
    principal,
    moratoriumMonths,
    simpleInterestAccrued,
    capitalizedPrincipalWithoutServicing,
    emiWithoutServicing,
    totalInterestWithoutServicing,
    emiWithServicing,
    totalInterestWithServicing,
    totalCostSavedByServicing: Math.max(0, totalInterestWithoutServicing - totalInterestWithServicing),
  };
}

// ─── Gold Loan Tiered LTV & Bullet Risk (RBI Apr 2026 Rules) ────────────────

export function calculateGoldLoanLTV(params: {
  goldValueInr: number;
  requestedLoanInr: number;
  annualRatePct: number;
  tenureMonths: number;
  isBulletRepayment: boolean;
}): GoldLoanLTVResult {
  const { goldValueInr, requestedLoanInr, annualRatePct, tenureMonths, isBulletRepayment } = params;

  let applicableMaxLtvPct = 75;
  if (requestedLoanInr <= 250000) applicableMaxLtvPct = 85;
  else if (requestedLoanInr <= 500000) applicableMaxLtvPct = 80;

  const maxEligibleLoanInr = Math.round((goldValueInr * applicableMaxLtvPct) / 100);
  const currentLtvPct = goldValueInr > 0 ? Number(((requestedLoanInr / goldValueInr) * 100).toFixed(2)) : 0;
  const isWithinRbiCap = currentLtvPct <= applicableMaxLtvPct;

  const bulletAccruedInterestInr = isBulletRepayment
    ? Math.round(requestedLoanInr * (annualRatePct / 100) * (tenureMonths / 12))
    : 0;
  const maturityTotalExposureInr = requestedLoanInr + bulletAccruedInterestInr;
  const maturityLtvPct =
    goldValueInr > 0 ? Number(((maturityTotalExposureInr / goldValueInr) * 100).toFixed(2)) : 0;

  // How much can gold price fall before maturity exposure hits applicableMaxLtvPct?
  const requiredGoldValueAtCap = maturityTotalExposureInr / (applicableMaxLtvPct / 100);
  const goldPriceDropBufferPct =
    goldValueInr > 0 ? Number((((goldValueInr - requiredGoldValueAtCap) / goldValueInr) * 100).toFixed(1)) : 0;

  let auctionRiskLevel: GoldLoanLTVResult['auctionRiskLevel'] = 'LOW';
  if (maturityLtvPct > applicableMaxLtvPct || goldPriceDropBufferPct < 5) auctionRiskLevel = 'HIGH';
  else if (isBulletRepayment || goldPriceDropBufferPct < 15) auctionRiskLevel = 'ELEVATED';

  return {
    goldValueInr,
    requestedLoanInr,
    applicableMaxLtvPct,
    maxEligibleLoanInr,
    currentLtvPct,
    isWithinRbiCap,
    bulletAccruedInterestInr,
    maturityTotalExposureInr,
    maturityLtvPct,
    goldPriceDropBufferPct,
    auctionRiskLevel,
    ruleCitation: 'RBI Gold Collateral Lending Tiered LTV Caps (Apr 2026): 85% <=₹2.5L, 80% ₹2.5–5L, 75% >₹5L.',
  };
}

// ─── Affordability & Rate-Shock Stress Test ───────────────────────────────────

export function calculateAffordability(
  profile: UserProfile,
  newEMI: number
): AffordabilityResult {
  const { monthlyIncome = 0, existingEMI = 0, monthlyExpenses = 0 } = profile;
  const safeIncome = Math.max(0, monthlyIncome);
  const totalEMI = Math.max(0, existingEMI) + Math.max(0, newEMI);
  const remainingCash = safeIncome - totalEMI - Math.max(0, monthlyExpenses);
  const debtToIncomeRatio = safeIncome > 0 ? totalEMI / safeIncome : (totalEMI > 0 ? 1 : 0);

  let score: number;
  if (debtToIncomeRatio <= 0.2) {
    score = 90 + Math.round(((0.2 - debtToIncomeRatio) / 0.2) * 10);
  } else if (debtToIncomeRatio <= 0.35) {
    score = 70 + Math.round(((0.35 - debtToIncomeRatio) / 0.15) * 20);
  } else if (debtToIncomeRatio <= 0.5) {
    score = 40 + Math.round(((0.5 - debtToIncomeRatio) / 0.15) * 30);
  } else if (debtToIncomeRatio <= 0.65) {
    score = 15 + Math.round(((0.65 - debtToIncomeRatio) / 0.15) * 25);
  } else {
    score = Math.max(0, Math.round((1 - debtToIncomeRatio) * 20));
  }
  if (remainingCash < 0) score = Math.min(score, 22);
  score = Math.min(100, Math.max(0, score));

  let label: AffordabilityResult['label'];
  let color: AffordabilityResult['color'];
  if (score >= 70) {
    label = 'COMFORTABLE';
    color = 'risk-low';
  } else if (score >= 50) {
    label = 'MANAGEABLE';
    color = 'risk-mid';
  } else if (score >= 25) {
    label = 'RISKY';
    color = 'risk-high';
  } else {
    label = 'UNSUSTAINABLE';
    color = 'risk-high-2';
  }

  return {
    score,
    label,
    color,
    newEMI,
    remainingCash,
    debtToIncomeRatio,
    details: {
      income: safeIncome,
      existingEMI,
      newEMI,
      expenses: monthlyExpenses,
      remainingCash,
    },
  };
}

export function calculateRateShockStressTest(
  profile: UserProfile,
  principal: number,
  baseRatePct: number,
  tenureMonths: number,
  shocksBps: number[] = [0, 50, 100, 150]
): RateShockStressRow[] {
  const baseEmi = calculateEMI(principal, baseRatePct, tenureMonths);
  return shocksBps.map((bps) => {
    const stressedRatePct = Number((baseRatePct + bps / 100).toFixed(2));
    const stressedEmi = calculateEMI(principal, stressedRatePct, tenureMonths);
    return {
      shockBps: bps,
      stressedRatePct,
      stressedEmi,
      emiIncrease: stressedEmi - baseEmi,
      affordability: calculateAffordability(profile, stressedEmi),
    };
  });
}

// ─── Fit / Red-Flag Score (Weights: Cost 35, Afford 30, Flex 15, Fees 10, Risk 10) ─

export function calculateLoanlyFitScore(
  breakdown: LoanBreakdown,
  profile: UserProfile,
  allBreakdowns: LoanBreakdown[],
  loanInput?: LoanInput
): LoanlyFitScore {
  const maxTrueCost = Math.max(...allBreakdowns.map((b) => b.trueCost));
  const minTrueCost = Math.min(...allBreakdowns.map((b) => b.trueCost));
  const range = maxTrueCost - minTrueCost;

  // 1. Total Cost Score (35 pts)
  const costRatio = range > 0 ? (maxTrueCost - breakdown.trueCost) / range : 0.85;
  const totalCostScore = Math.round(14 + costRatio * 21); // 14..35

  // 2. Affordability Score (30 pts)
  const affordability = calculateAffordability(profile, breakdown.emi);
  const affordabilityScore = Math.round((affordability.score / 100) * 30);

  // 3. Flexibility Score (15 pts)
  const rateType = loanInput?.rateType ?? 'floating';
  const foreclosurePct = loanInput?.foreclosurePct ?? 0;
  const prepayPct = loanInput?.prepaymentPenaltyPct ?? 0;
  let flexibilityScore = 15;
  if (rateType === 'fixed' && (foreclosurePct > 0 || prepayPct > 0)) {
    flexibilityScore = Math.max(3, Math.round(15 - foreclosurePct * 1.5 - prepayPct));
  } else if (foreclosurePct > 0 || prepayPct > 0) {
    flexibilityScore = 4; // Flagged potential violation on floating
  }

  // 4. Fees Score (10 pts)
  const totalFees = breakdown.processingFee + breakdown.gst + breakdown.insurancePremium + breakdown.otherFees;
  const feeRatio = totalFees / (breakdown.principal || 1);
  const feesScore = Math.max(0, Math.min(10, Math.round((1 - feeRatio * 18) * 10)));

  // 5. Risk & Transparency Score (10 pts)
  let riskTransparencyScore = 10;
  if (loanInput && loanInput.disclosedInKfs === false) riskTransparencyScore -= 5;
  if (breakdown.insurancePremium > 0) riskTransparencyScore -= 2;
  if (rateType === 'floating' && foreclosurePct > 0) riskTransparencyScore -= 3;
  riskTransparencyScore = Math.max(1, riskTransparencyScore);

  const total = Math.min(
    100,
    Math.max(0, totalCostScore + affordabilityScore + flexibilityScore + feesScore + riskTransparencyScore)
  );

  const trafficLight: LoanlyFitScore['trafficLight'] =
    total >= 70 ? 'GREEN' : total >= 45 ? 'AMBER' : 'RED';

  const rationales: string[] = [
    `Total Cost (${totalCostScore}/35): True cost ${formatINR(breakdown.trueCost)} (${breakdown.nominalAprPct}% nominal APR).`,
    `Affordability (${affordabilityScore}/30): DTI ${(affordability.debtToIncomeRatio * 100).toFixed(1)}% (${affordability.label}).`,
    `Flexibility (${flexibilityScore}/15): ${rateType === 'floating' && foreclosurePct === 0 ? '0% prepayment/foreclosure lock-in.' : `${foreclosurePct}% foreclosure / ${prepayPct}% prepay terms.`}`,
    `Fees (${feesScore}/10): Upfront fees + GST + insurance total ${formatINR(totalFees)} (${(feeRatio * 100).toFixed(2)}% of principal).`,
    `Transparency & Risk (${riskTransparencyScore}/10): ${loanInput?.disclosedInKfs === false ? 'KFS confirmation missing — verify all charges before signing.' : 'KFS disclosure checked.'}`,
  ];

  return {
    score: total,
    label: total >= 75 ? 'EXCELLENT FIT' : total >= 55 ? 'GOOD FIT' : total >= 35 ? 'FAIR FIT' : 'POOR FIT',
    trafficLight,
    breakdown: {
      totalCostScore,
      affordabilityScore,
      flexibilityScore,
      feesScore,
      riskTransparencyScore,
      interestWeight: totalCostScore,
      feeWeight: feesScore,
      tenureWeight: flexibilityScore,
      affordabilityWeight: affordabilityScore,
    },
    rationales,
  };
}

// ─── Amortization ────────────────────────────────────────────────────────────

export function calculateAmortizationSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number
): AmortizationRow[] {
  if (principal <= 0 || tenureMonths <= 0) return [];
  const r = annualRate / 1200;
  const rawEmi = calculateRawEMI(principal, annualRate, tenureMonths);
  const emi = Math.round(rawEmi);
  const rows: AmortizationRow[] = [];
  let balance = principal;

  for (let month = 1; month <= tenureMonths; month++) {
    const interestPart = Math.round(balance * r);
    const principalPart = month === tenureMonths ? Math.round(balance) : Math.max(0, emi - interestPart);
    balance = Math.max(0, balance - principalPart);
    rows.push({
      month,
      emi: month === tenureMonths ? principalPart + interestPart : emi,
      principal: principalPart,
      interest: interestPart,
      balance: Math.round(balance),
    });
  }
  return rows;
}

// ─── Refinance & Balance Transfer Calculation ─────────────────────────────────

export function calculateRefinanceComparison(input: RefinanceInput): RefinanceResult {
  const {
    existingPrincipal,
    existingRate,
    remainingTenureMonths,
    newRate,
    newTenureMonths,
    switchingCosts,
    existingRateType = 'floating',
    existingSanctionDate = '2026-06-01',
    foreclosurePctIfFixed = 0,
    disclosedInKfs = true,
  } = input;

  const fcCheck = evaluateForeclosureLegality({
    rateType: existingRateType,
    sanctionDate: existingSanctionDate,
    foreclosurePct: foreclosurePctIfFixed,
    disclosedInKfs,
    outstandingPrincipal: existingPrincipal,
  });

  const foreclosureFeeApplied = fcCheck.allowableFeeInr;
  const effectiveSwitchingCosts = switchingCosts + foreclosureFeeApplied;

  const rawCurrentEmi = calculateRawEMI(existingPrincipal, existingRate, remainingTenureMonths);
  const currentEMI = Math.round(rawCurrentEmi);
  const currentRemainingInterest = Math.max(0, Math.round(rawCurrentEmi * remainingTenureMonths - existingPrincipal));

  const rawNewEmi = calculateRawEMI(existingPrincipal, newRate, newTenureMonths);
  const newEMI = Math.round(rawNewEmi);
  const newTotalInterest = Math.max(0, Math.round(rawNewEmi * newTenureMonths - existingPrincipal));

  const grossInterestSaved = Math.max(0, currentRemainingInterest - newTotalInterest);
  const netLifetimeSavings = grossInterestSaved - effectiveSwitchingCosts;

  const monthlySavings = currentEMI - newEMI;
  const monthlyAvgInterestSaved = grossInterestSaved > 0 ? grossInterestSaved / newTenureMonths : 0;
  const breakEvenMonths =
    monthlySavings > 0
      ? Math.ceil(effectiveSwitchingCosts / monthlySavings)
      : monthlyAvgInterestSaved > 0
        ? Math.ceil(effectiveSwitchingCosts / monthlyAvgInterestSaved)
        : 999;

  const isViable = netLifetimeSavings > 15000 && breakEvenMonths <= Math.min(24, remainingTenureMonths / 2);

  let recommendation = '';
  if (isViable) {
    recommendation = `Refinancing saves ${formatINR(netLifetimeSavings)} net after ${formatINR(effectiveSwitchingCosts)} total switching costs (foreclosure fee: ${formatINR(foreclosureFeeApplied)}), breaking even in ${breakEvenMonths} months.`;
  } else if (netLifetimeSavings > 0) {
    recommendation = `Marginal net gain (${formatINR(netLifetimeSavings)}) after ${formatINR(effectiveSwitchingCosts)} switching costs. Request an internal rate-conversion reset from your current bank first.`;
  } else {
    recommendation = `Not cost-effective: switching costs (${formatINR(effectiveSwitchingCosts)}) exceed projected interest savings (${formatINR(grossInterestSaved)}).`;
  }

  return {
    currentMonthlyEMI: currentEMI,
    newMonthlyEMI: newEMI,
    currentRemainingInterest,
    newTotalInterest,
    grossInterestSaved,
    effectiveSwitchingCosts,
    foreclosureFeeApplied,
    netLifetimeSavings,
    breakEvenMonths: Math.max(1, breakEvenMonths),
    isViable,
    recommendation,
  };
}

// ─── Life Happens Simulator ───────────────────────────────────────────────────

export function simulateLifeEvents(input: LifeEventInput): LifeEventResult {
  const {
    baseLoan,
    profile,
    incomeChangePct,
    rateShockBps,
    emergencyExpenseInr,
    extraMonthlyPrepayInr,
    lumpSumPrepayInr,
    keepEmiConstantOnHike,
  } = input;

  const stressedIncome = Math.max(0, Math.round(profile.monthlyIncome * (1 + incomeChangePct / 100)));
  const stressedRatePct = Math.max(0.5, Number((baseLoan.annualRate + rateShockBps / 100).toFixed(2)));

  const baseBreakdown = calculateLoanBreakdown(baseLoan);
  const effectivePrincipal = Math.max(0, baseLoan.principal - lumpSumPrepayInr);

  // If emergency expense occurs, model a 12-month liquidity drain (or short-term EMI equivalent if exceeding savings)
  const emergencyMonthlyDrag = emergencyExpenseInr > 0 ? Math.round(emergencyExpenseInr / 12) : 0;

  let newEmi = baseBreakdown.emi;
  let newPayoffMonths = baseLoan.tenureMonths;
  let negativeAmortization = false;
  let totalInterest = baseBreakdown.totalInterest;

  const rNew = stressedRatePct / 1200;
  if (effectivePrincipal <= 0) {
    newEmi = 0;
    newPayoffMonths = 0;
    totalInterest = 0;
  } else if (keepEmiConstantOnHike && rateShockBps > 0 && lumpSumPrepayInr === 0) {
    const shock = calculateRateShockAndTenureExtension({
      principal: baseLoan.principal,
      initialRatePct: baseLoan.annualRate,
      initialTenureMonths: baseLoan.tenureMonths,
      elapsedMonths: 0,
      newRatePct: stressedRatePct,
    });
    negativeAmortization = shock.negativeAmortization;
    newEmi = baseBreakdown.emi + extraMonthlyPrepayInr;
    if (!negativeAmortization) {
      const prepayRes = calculatePrepaymentImpact({
        principal: effectivePrincipal,
        annualRate: stressedRatePct,
        tenureMonths: shock.extendedRemainingMonths,
        extraMonthlyPayment: extraMonthlyPrepayInr,
      });
      newPayoffMonths = prepayRes.newMonths;
      totalInterest = prepayRes.newTotalInterest;
    } else {
      newPayoffMonths = 999;
      totalInterest = shock.extraInterestIfTenureExtends + baseBreakdown.totalInterest;
    }
  } else {
    const prepayRes = calculatePrepaymentImpact({
      principal: effectivePrincipal,
      annualRate: stressedRatePct,
      tenureMonths: baseLoan.tenureMonths,
      extraMonthlyPayment: extraMonthlyPrepayInr,
    });
    newEmi = calculateEMI(effectivePrincipal, stressedRatePct, baseLoan.tenureMonths) + extraMonthlyPrepayInr;
    newPayoffMonths = prepayRes.newMonths;
    totalInterest = prepayRes.newTotalInterest;
  }

  const stressedProfile: UserProfile = {
    ...profile,
    monthlyIncome: stressedIncome,
    monthlyExpenses: profile.monthlyExpenses + emergencyMonthlyDrag,
  };
  const affordability = calculateAffordability(stressedProfile, newEmi);
  const monthlyCashAfterShock = affordability.remainingCash;

  const monthlyEssentialOutflow = profile.existingEMI + newEmi + profile.monthlyExpenses;
  const liquidReserve = Math.max(0, profile.monthlySavings * 6 - emergencyExpenseInr);
  const monthsOfBufferIfJobLoss =
    monthlyEssentialOutflow > 0 ? Number((liquidReserve / monthlyEssentialOutflow).toFixed(1)) : 0;

  const mitigations: string[] = [];
  if (negativeAmortization) {
    mitigations.push('EMI does not cover monthly interest at this rate shock — ask your lender to increase EMI or make an immediate principal prepayment.');
  }
  if (monthlyCashAfterShock < 0) {
    mitigations.push(`Monthly deficit of ${formatINR(Math.abs(monthlyCashAfterShock))}: pause discretionary outlays, request a temporary tenure extension, or explore RBI restructuring.`);
  }
  if (rateShockBps > 0 && keepEmiConstantOnHike && !negativeAmortization && newPayoffMonths > baseLoan.tenureMonths) {
    mitigations.push(
      `Silent tenure extension adds ${newPayoffMonths - baseLoan.tenureMonths} months (+${formatINR(totalInterest - baseBreakdown.totalInterest)} interest). Stepping up EMI by ${formatINR(
        calculateEMI(baseLoan.principal, stressedRatePct, baseLoan.tenureMonths) - baseBreakdown.emi
      )} preserves your payoff date.`
    );
  }
  if (mitigations.length === 0) {
    mitigations.push('Your cash buffer remains positive under this stress scenario. Consider directing surplus into principal prepayment (0% fee on floating individual loans).');
  }

  // Timeline comparison every ~10% of tenure
  const baseSched = calculateAmortizationSchedule(baseLoan.principal, baseLoan.annualRate, baseLoan.tenureMonths);
  const stressedSched = negativeAmortization
    ? []
    : calculateAmortizationSchedule(effectivePrincipal, stressedRatePct, Math.min(360, newPayoffMonths));
  const maxLen = Math.max(baseSched.length, stressedSched.length);
  const step = Math.max(1, Math.floor(maxLen / 12));
  const timelineComparison: LifeEventResult['timelineComparison'] = [];
  for (let m = 1; m <= maxLen; m += step) {
    const bRow = baseSched[m - 1];
    const sRow = stressedSched[m - 1];
    timelineComparison.push({
      month: m,
      baselineBalance: bRow ? bRow.balance : 0,
      stressedBalance: negativeAmortization ? Math.round(baseLoan.principal * (1 + rNew * m * 0.1)) : sRow ? sRow.balance : 0,
    });
  }

  return {
    stressedIncome,
    stressedRatePct,
    newEmi,
    newPayoffMonths,
    addedOrSavedMonths: negativeAmortization ? 999 : newPayoffMonths - baseLoan.tenureMonths,
    negativeAmortization,
    monthlyCashAfterShock,
    monthsOfBufferIfJobLoss,
    affordability,
    totalInterest,
    interestDeltaVsBaseline: totalInterest - baseBreakdown.totalInterest,
    mitigations,
    timelineComparison,
  };
}

// ─── Formatting Helpers ──────────────────────────────────────────────────────

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)}Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  return `${sign}₹${Math.round(abs)}`;
}
