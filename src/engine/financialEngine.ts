/**
 * LOANLY / LoanWise Financial Engine
 * Deterministic math — zero dependency on AI layer.
 * All rupee values are in INR (whole numbers, no decimals stored).
 */

export interface LoanInput {
  principal: number;       // ₹
  annualRate: number;      // % e.g. 10.5
  tenureMonths: number;    // e.g. 36
  processingFee: number;   // ₹
  gst: number;             // ₹ (GST on processing fee, typically 18%)
  insurancePremium?: number; // ₹
  otherFees?: number;      // ₹ (hidden/miscellaneous)
  prepaymentPenaltyPct?: number; // % of outstanding
  foreclosurePct?: number;       // % of outstanding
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
  trueCost: number;          // principal + all interest + all fees
  costAbovePrincipal: number; // trueCost - principal
}

export interface UserProfile {
  monthlyIncome: number;     // ₹
  existingEMI: number;       // ₹ total existing monthly EMI
  monthlyExpenses: number;   // ₹ essential (rent, food, utilities)
  monthlySavings: number;    // ₹
  employmentType: 'salaried' | 'self-employed' | 'business' | 'business-owner' | 'freelancer' | 'other';
  loanPurpose: string;
}

export interface AffordabilityResult {
  score: number;             // 0–100
  label: 'COMFORTABLE' | 'MANAGEABLE' | 'RISKY' | 'UNSUSTAINABLE';
  color: 'risk-low' | 'risk-mid' | 'risk-high' | 'risk-high-2';
  newEMI: number;
  remainingCash: number;     // after all obligations + expenses
  debtToIncomeRatio: number; // (existingEMI + newEMI) / income
  details: {
    income: number;
    existingEMI: number;
    newEMI: number;
    expenses: number;
    remainingCash: number;
  };
}

export interface LoanlyFitScore {
  score: number;             // 0–100
  label: string;
  breakdown: {
    interestWeight: number;
    feeWeight: number;
    tenureWeight: number;
    affordabilityWeight: number;
  };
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

// ─── Refinance & Balance Transfer ─────────────────────────────────────────────

export interface RefinanceInput {
  existingPrincipal: number;
  existingRate: number;
  remainingTenureMonths: number;
  newRate: number;
  newTenureMonths: number;
  switchingCosts: number; // processing fee + valuation + stamp duty
}

export interface RefinanceResult {
  currentMonthlyEMI: number;
  newMonthlyEMI: number;
  currentRemainingInterest: number;
  newTotalInterest: number;
  grossInterestSaved: number;
  netLifetimeSavings: number;
  breakEvenMonths: number;
  isViable: boolean;
  recommendation: string;
}

// ─── Lender Red Flag Catalog ──────────────────────────────────────────────────

export interface RedFlagItem {
  id: string;
  title: string;
  category: 'FEE_STRUCTURE' | 'FORECLOSURE_RULE' | 'INSURANCE_BUNDLING' | 'PENAL_INTEREST' | 'RATE_BENCHMARK';
  severity: 'low' | 'medium' | 'high';
  plainDescription: string;
  ruleCitation: string;
  actionScript: string;
}

export const LENDER_RED_FLAG_LIBRARY: RedFlagItem[] = [
  {
    id: 'RF-01',
    title: 'Floating Rate Foreclosure / Prepayment Penalty',
    category: 'FORECLOSURE_RULE',
    severity: 'high',
    plainDescription: 'Lender charges 2%–4% fee for early closure or partial prepayment on a floating rate loan.',
    ruleCitation: 'RBI Circular DBOD.No.Dir.BC.107/13.03.00/2011-12 strictly prohibits prepayment/foreclosure penalties on all floating-rate term loans to individual borrowers.',
    actionScript: 'Demand removal of clause: "Under RBI Master Directives, foreclosure fees on floating rate retail loans are prohibited. Please provide a clean Key Fact Statement without prepayment charges."',
  },
  {
    id: 'RF-02',
    title: 'Bundled Loan Protection Insurance in Principal',
    category: 'INSURANCE_BUNDLING',
    severity: 'high',
    plainDescription: 'Loan protection or credit life insurance premium is added to the principal balance, charging compound interest on the policy itself.',
    ruleCitation: 'IRDAI and RBI Fair Practice Directives state loan insurance is strictly voluntary and must never be made a mandatory prerequisite for sanction.',
    actionScript: 'Tell the credit manager: "I decline the bundled insurance product and request disbursement of the net sanctioned principal. I maintain independent term coverage."',
  },
  {
    id: 'RF-03',
    title: 'Compounding Penal Interest on Delayed EMIs',
    category: 'PENAL_INTEREST',
    severity: 'medium',
    plainDescription: 'Overdue EMIs attract compounding penal interest rates instead of standard flat reasonable administrative penalties.',
    ruleCitation: 'RBI Fair Lending Guidelines (2024) require penal charges to be treated as separate flat administrative penalties, prohibiting penal interest compounding.',
    actionScript: 'Verify in sanction letter that late fees are flat administrative penalties without compounding interest additions.',
  },
  {
    id: 'RF-04',
    title: 'Gross Sanction Fee Deduction',
    category: 'FEE_STRUCTURE',
    severity: 'medium',
    plainDescription: 'Processing fees (e.g. 1.5%) are computed on the gross sanctioned limit rather than the actual disbursed principal amount.',
    ruleCitation: 'RBI Fair Practices Code requires full upfront transparency on net disbursement deductions in the Key Fact Statement (KFS).',
    actionScript: 'Negotiate: "I request processing fees to be levied strictly on the net disbursed tranche or capped at a flat pre-agreed ceiling."',
  },
  {
    id: 'RF-05',
    title: 'Broken-Period Interest Upfront Surcharge',
    category: 'FEE_STRUCTURE',
    severity: 'low',
    plainDescription: 'Interest between disbursement date and first EMI cycle is deducted upfront from loan disbursement.',
    ruleCitation: 'Standard accounting practices mandate broken-period interest to be clearly disclosed in the amortization schedule.',
    actionScript: 'Align loan disbursement date with your first billing cycle to eliminate broken-period interest deductions.',
  },
  {
    id: 'RF-06',
    title: 'Opaque Rate Benchmark (Internal vs EBLR)',
    category: 'RATE_BENCHMARK',
    severity: 'high',
    plainDescription: 'Loan is tied to an internal proprietary benchmark rather than RBI External Benchmark Lending Rate (Repo Rate).',
    ruleCitation: 'RBI mandates all floating rate retail loans by scheduled commercial banks to be benchmarked to an External Benchmark (EBLR/Repo Rate).',
    actionScript: 'Confirm in writing: "Please state the Repo Rate spread and reset periodicity (3 months) explicitly in the sanction letter."',
  },
];

// ─── Core Formula ───────────────────────────────────────────────────────────

export function calculateEMI(principal: number, annualRate: number, tenureMonths: number): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRate <= 0) return Math.round(principal / tenureMonths);
  const r = annualRate / 12 / 100;
  const n = tenureMonths;
  const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return isNaN(emi) || !isFinite(emi) ? 0 : Math.round(emi);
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

  const emi = calculateEMI(principal, annualRate, tenureMonths);
  const totalRepayment = emi * tenureMonths;
  const totalInterest = Math.max(0, totalRepayment - principal);
  const totalFees = processingFee + gst + insurancePremium + otherFees;
  const trueCost = totalRepayment + totalFees;
  const costAbovePrincipal = Math.max(0, trueCost - principal);

  return {
    principal,
    emi,
    totalRepayment,
    totalInterest,
    processingFee,
    gst,
    insurancePremium,
    otherFees,
    trueCost,
    costAbovePrincipal,
  };
}

// ─── Affordability ───────────────────────────────────────────────────────────

export function calculateAffordability(
  profile: UserProfile,
  newEMI: number
): AffordabilityResult {
  const { monthlyIncome = 0, existingEMI = 0, monthlyExpenses = 0 } = profile;
  const safeIncome = Math.max(0, monthlyIncome);
  const totalEMI = Math.max(0, existingEMI) + Math.max(0, newEMI);
  const remainingCash = safeIncome - totalEMI - Math.max(0, monthlyExpenses);
  const debtToIncomeRatio = safeIncome > 0 ? totalEMI / safeIncome : (totalEMI > 0 ? 1 : 0);

  // Score: 100 = very comfortable, 0 = unsustainable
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

// ─── Fit Score ───────────────────────────────────────────────────────────────

export function calculateLoanlyFitScore(
  breakdown: LoanBreakdown,
  profile: UserProfile,
  allBreakdowns: LoanBreakdown[]
): LoanlyFitScore {
  const maxTrueCost = Math.max(...allBreakdowns.map((b) => b.trueCost));
  const minTrueCost = Math.min(...allBreakdowns.map((b) => b.trueCost));
  const range = maxTrueCost - minTrueCost || 1;

  const costScore = ((maxTrueCost - breakdown.trueCost) / range) * 40; // 40 pts
  const affordability = calculateAffordability(profile, breakdown.emi);
  const affordScore = (affordability.score / 100) * 40; // 40 pts
  const feeRatio = (breakdown.processingFee + breakdown.gst) / (breakdown.principal || 1);
  const feeScore = Math.max(0, (1 - feeRatio * 20) * 20); // 20 pts

  const total = Math.round(costScore + affordScore + feeScore);

  return {
    score: Math.min(100, Math.max(0, total)),
    label: total >= 75 ? 'EXCELLENT FIT' : total >= 55 ? 'GOOD FIT' : total >= 35 ? 'FAIR FIT' : 'POOR FIT',
    breakdown: {
      interestWeight: Math.round(costScore * 0.6),
      feeWeight: Math.round(feeScore),
      tenureWeight: Math.round(costScore * 0.4),
      affordabilityWeight: Math.round(affordScore),
    },
  };
}

// ─── Amortization ────────────────────────────────────────────────────────────

export function calculateAmortizationSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number
): AmortizationRow[] {
  const r = annualRate / 12 / 100;
  const emi = calculateEMI(principal, annualRate, tenureMonths);
  const rows: AmortizationRow[] = [];
  let balance = principal;

  for (let month = 1; month <= tenureMonths; month++) {
    const interestPart = Math.round(balance * r);
    const principalPart = emi - interestPart;
    balance = Math.max(0, balance - principalPart);
    rows.push({ month, emi, principal: principalPart, interest: interestPart, balance });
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
  } = input;

  const currentEMI = calculateEMI(existingPrincipal, existingRate, remainingTenureMonths);
  const currentTotalRepayment = currentEMI * remainingTenureMonths;
  const currentRemainingInterest = Math.max(0, currentTotalRepayment - existingPrincipal);

  const newEMI = calculateEMI(existingPrincipal, newRate, newTenureMonths);
  const newTotalRepayment = newEMI * newTenureMonths;
  const newTotalInterest = Math.max(0, newTotalRepayment - existingPrincipal);

  const grossInterestSaved = Math.max(0, currentRemainingInterest - newTotalInterest);
  const netLifetimeSavings = grossInterestSaved - switchingCosts;

  const monthlySavings = currentEMI - newEMI;
  const breakEvenMonths =
    monthlySavings > 0 ? Math.ceil(switchingCosts / monthlySavings) : Math.ceil(switchingCosts / (grossInterestSaved / newTenureMonths));

  const isViable = netLifetimeSavings > 15000 && breakEvenMonths <= Math.min(24, remainingTenureMonths / 2);

  let recommendation = '';
  if (isViable) {
    recommendation = `Refinancing is financially beneficial: saves ${formatINR(netLifetimeSavings)} net after paying ${formatINR(switchingCosts)} in switching fees, breaking even in ${breakEvenMonths} months.`;
  } else if (netLifetimeSavings > 0) {
    recommendation = `Marginal benefit: net savings of ${formatINR(netLifetimeSavings)} may not justify the paperwork. Ask your existing lender for an internal rate reduction first.`;
  } else {
    recommendation = `Not recommended: switching costs of ${formatINR(switchingCosts)} exceed expected interest savings.`;
  }

  return {
    currentMonthlyEMI: currentEMI,
    newMonthlyEMI: newEMI,
    currentRemainingInterest,
    newTotalInterest,
    grossInterestSaved,
    netLifetimeSavings,
    breakEvenMonths: Math.max(1, breakEvenMonths),
    isViable,
    recommendation,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatINRCompact(amount: number): string {
  if (amount >= 10_00_000) return `₹${(amount / 10_00_000).toFixed(1)}L`;
  if (amount >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
}
