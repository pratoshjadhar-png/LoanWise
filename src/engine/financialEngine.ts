/**
 * LOANLY Financial Engine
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
}

export interface SimulatorResult {
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  payoffMonths: number;
  trueCost: number;
  affordability: AffordabilityResult;
  interestSaved?: number;    // vs base scenario
  monthsSaved?: number;
}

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
    score = 90 + Math.round((0.2 - debtToIncomeRatio) / 0.2 * 10);
  } else if (debtToIncomeRatio <= 0.35) {
    score = 70 + Math.round((0.35 - debtToIncomeRatio) / 0.15 * 20);
  } else if (debtToIncomeRatio <= 0.5) {
    score = 40 + Math.round((0.5 - debtToIncomeRatio) / 0.15 * 30);
  } else if (debtToIncomeRatio <= 0.65) {
    score = 15 + Math.round((0.65 - debtToIncomeRatio) / 0.15 * 25);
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
      income: monthlyIncome,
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
  // Compare against other loans — normalize within the set
  const maxTrueCost = Math.max(...allBreakdowns.map((b) => b.trueCost));
  const minTrueCost = Math.min(...allBreakdowns.map((b) => b.trueCost));
  const range = maxTrueCost - minTrueCost || 1;

  const costScore = ((maxTrueCost - breakdown.trueCost) / range) * 40; // 40 pts
  const affordability = calculateAffordability(profile, breakdown.emi);
  const affordScore = (affordability.score / 100) * 40; // 40 pts
  const feeRatio = (breakdown.processingFee + breakdown.gst) / breakdown.principal;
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

// ─── Remaining Balance ────────────────────────────────────────────────────────

export function getRemainingBalance(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  paidInstallments: number
): number {
  const schedule = calculateAmortizationSchedule(principal, annualRate, tenureMonths);
  const row = schedule[paidInstallments - 1];
  return row ? row.balance : 0;
}

// ─── Simulator ───────────────────────────────────────────────────────────────

export function simulateScenario(
  input: SimulatorInput,
  baseResult?: SimulatorResult
): SimulatorResult {
  const { loanInput, profile, extraMonthlyPayment = 0 } = input;
  const { principal, annualRate, tenureMonths } = loanInput;

  const baseEMI = calculateEMI(principal, annualRate, tenureMonths);
  const effectiveEMI = baseEMI + extraMonthlyPayment;
  const r = annualRate / 12 / 100;

  // Compute actual payoff with extra payments
  let balance = principal;
  let months = 0;
  let totalInterestPaid = 0;
  const maxMonths = tenureMonths * 2;

  while (balance > 0 && months < maxMonths) {
    const interestPart = balance * r;
    totalInterestPaid += interestPart;
    const principalPart = Math.min(effectiveEMI - interestPart, balance);
    balance -= principalPart;
    months++;
    if (effectiveEMI <= interestPart && extraMonthlyPayment === 0) {
      // Infinite loan — cap it
      months = tenureMonths;
      totalInterestPaid = baseEMI * tenureMonths - principal;
      break;
    }
  }

  const totalRepayment = Math.round(baseEMI * months + extraMonthlyPayment * months);
  const trueCost =
    totalRepayment +
    loanInput.processingFee +
    loanInput.gst +
    (loanInput.insurancePremium ?? 0) +
    (loanInput.otherFees ?? 0);

  const affordability = calculateAffordability(profile, effectiveEMI);

  const result: SimulatorResult = {
    emi: effectiveEMI,
    totalInterest: Math.round(totalInterestPaid),
    totalRepayment,
    payoffMonths: months,
    trueCost,
    affordability,
  };

  if (baseResult) {
    result.interestSaved = baseResult.totalInterest - result.totalInterest;
    result.monthsSaved = baseResult.payoffMonths - result.payoffMonths;
  }

  return result;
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
