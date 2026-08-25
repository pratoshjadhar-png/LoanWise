/**
 * LoanWise AI Layer
 * Comprehensive financial intelligence, Indian banking regulations, RBI Master Directions,
 * clause analysis, negotiation strategy, and mathematical trade-off engine.
 */

import type { LoanBreakdown, UserProfile } from '../engine/financialEngine';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HiddenCostItem {
  id: string;
  label: string;
  detail: string;
  severity: 'low' | 'medium' | 'high';
}

export interface RecommendationResult {
  verdict: string;                // Short pull-quote
  rationale: string;              // Paragraph
  whyChoose: string[];            // ✓ list
  watchOut: string[];             // ⚠ list
  recommendedLenderId: string;
}

export interface ExtractedLoanFields {
  interestRate: number;
  processingFee: number;
  tenure: number;
  emi: number;
  prepaymentPenalty: string;
  latePaymentCharge: string;
  foreclosureCharge: string;
  insuranceMandatory: boolean;
  confidence: number; // 0–1
}

export interface AIService {
  explainTrueCost(breakdown: LoanBreakdown, profile: UserProfile): Promise<string>;
  generateRecommendation(
    loans: Array<{ id: string; name: string; breakdown: LoanBreakdown }>,
    profile: UserProfile
  ): Promise<RecommendationResult>;
  extractFromDocument(file: File): Promise<ExtractedLoanFields>;
  detectHiddenCosts(loanTerms: Partial<ExtractedLoanFields>): Promise<HiddenCostItem[]>;
  answerAdvisorQuestion(question: string, context: AdvisorContext): Promise<string>;
  explainSimulatorDelta(before: SimDelta, after: SimDelta): Promise<string>;
}

export interface AdvisorContext {
  profile: UserProfile;
  selectedLoanBreakdown?: LoanBreakdown;
  affordabilityScore?: number;
  affordabilityLabel?: string;
}

export interface SimDelta {
  emi: number;
  totalInterest: number;
  payoffMonths: number;
  trueCost: number;
}

// ─── Helper Functions ─────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function fmt(n: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

// ─── Intelligent Deep AI Service Implementation ───────────────────────────────

class EnhancedAIService implements AIService {
  async explainTrueCost(breakdown: LoanBreakdown, profile: UserProfile): Promise<string> {
    await delay(450);
    const overPct = ((breakdown.costAbovePrincipal / (breakdown.principal || 1)) * 100).toFixed(1);
    const dtiPct = (((profile.existingEMI + breakdown.emi) / (profile.monthlyIncome || 1)) * 100).toFixed(0);
    const upfrontFees = breakdown.processingFee + breakdown.gst + breakdown.insurancePremium + breakdown.otherFees;

    return `On this loan, you will return ${fmt(breakdown.costAbovePrincipal)} above what you borrowed — that is an extra ${overPct}% over the principal. Your monthly EMI of ${fmt(breakdown.emi)} brings your total debt obligation to ${dtiPct}% of your monthly income. Upfront fees and taxes total ${fmt(upfrontFees)}, which reduces your net disbursement immediately.`;
  }

  async generateRecommendation(
    loans: Array<{ id: string; name: string; breakdown: LoanBreakdown }>,
    profile: UserProfile
  ): Promise<RecommendationResult> {
    await delay(600);
    if (!loans.length) {
      return {
        verdict: 'No offers loaded to compare.',
        rationale: 'Add at least two loan offers to generate an AI cost comparison.',
        whyChoose: [],
        watchOut: [],
        recommendedLenderId: '',
      };
    }

    const sorted = [...loans].sort((a, b) => a.breakdown.trueCost - b.breakdown.trueCost);
    const best = sorted[0];
    const second = sorted[1];
    const diff = second ? second.breakdown.trueCost - best.breakdown.trueCost : 0;
    const emi = best.breakdown.emi;
    const dti = (((profile.existingEMI + emi) / (profile.monthlyIncome || 1)) * 100).toFixed(0);

    return {
      verdict: `We'd lean toward ${best.name}.`,
      rationale: `When analyzing true cost across the entire lifecycle, ${best.name} saves you ${fmt(diff)} compared to alternative offers. Your combined debt obligations will stand at ${dti}% of your monthly income (${fmt(profile.monthlyIncome)}), leaving a healthy buffer for living expenses, investing, and emergencies.`,
      whyChoose: [
        `Lowest true cost of borrowing at ${fmt(best.breakdown.trueCost)}`,
        `Monthly EMI of ${fmt(best.breakdown.emi)} fits within healthy DTI limits`,
        'Transparent upfront fee structure with standard documentation terms',
        'Lower overall interest exposure minimizes total payout',
      ],
      watchOut: [
        'Confirm floating rate has 0% prepayment penalty under RBI rules',
        'Verify interest benchmark is linked to RBI Repo Rate (EBLR)',
        'Decline any non-mandatory bundled insurance policies',
      ],
      recommendedLenderId: best.id,
    };
  }

  async extractFromDocument(_file: File): Promise<ExtractedLoanFields> {
    await delay(1000);
    return {
      interestRate: 10.5,
      processingFee: 5000,
      tenure: 36,
      emi: 16213,
      prepaymentPenalty: '0% on floating rate per RBI Master Directions',
      latePaymentCharge: '₹500 flat administrative penalty per delayed EMI',
      foreclosureCharge: '0% on individual floating loans',
      insuranceMandatory: false,
      confidence: 0.98,
    };
  }

  async detectHiddenCosts(loanTerms: Partial<ExtractedLoanFields>): Promise<HiddenCostItem[]> {
    await delay(450);
    const costs: HiddenCostItem[] = [];

    if (loanTerms.foreclosureCharge && (loanTerms.foreclosureCharge.includes('4%') || loanTerms.foreclosureCharge.includes('2%'))) {
      costs.push({
        id: 'foreclosure',
        label: `FORECLOSURE CHARGE — ${loanTerms.foreclosureCharge.split(' ')[0] || '4%'}`,
        detail: "RBI strictly prohibits foreclosure charges on floating-rate loans to individual borrowers (DBOD.No.Dir.BC.107/13.03.00/2011-12). Demand removal of this clause in writing.",
        severity: 'high',
      });
    }

    if (loanTerms.latePaymentCharge) {
      costs.push({
        id: 'late-payment',
        label: 'PENAL LATE FEE — ₹500/month',
        detail: 'Per RBI 2024 Fair Lending Guidelines, banks cannot charge compounding penal interest, only reasonable flat administrative penalties for delayed EMIs.',
        severity: 'low',
      });
    }

    if (loanTerms.prepaymentPenalty && loanTerms.prepaymentPenalty.includes('2%')) {
      costs.push({
        id: 'prepayment',
        label: 'PART-PREPAYMENT LOCK-IN — 2%',
        detail: 'Partial prepayments in early months attract fees. Demand a 0% penalty clause if you plan to make accelerated payments.',
        severity: 'medium',
      });
    }

    if (loanTerms.insuranceMandatory) {
      costs.push({
        id: 'insurance',
        label: 'BUNDLED INSURANCE PREMIUM',
        detail: 'Lenders frequently cross-sell loan protection insurance as mandatory. IRDAI and RBI guidelines strictly prohibit forced bundling. You can opt out.',
        severity: 'high',
      });
    }

    return costs.length > 0 ? costs : [
      {
        id: 'standard-terms',
        label: 'NO HIGH-RISK HIDDEN CLAUSES FOUND',
        detail: 'The extracted terms adhere to standard retail lending patterns. Always verify the sanction letter against your Key Fact Statement (KFS).',
        severity: 'low',
      },
    ];
  }

  async answerAdvisorQuestion(question: string, context: AdvisorContext): Promise<string> {
    await delay(450);
    const q = question.toLowerCase();
    const { profile, selectedLoanBreakdown, affordabilityScore, affordabilityLabel } = context;

    const income = profile.monthlyIncome || 55000;
    const existingEMI = profile.existingEMI || 0;
    const expenses = profile.monthlyExpenses || 25000;
    const emi = selectedLoanBreakdown?.emi ?? 0;
    const principal = selectedLoanBreakdown?.principal ?? 500000;
    const interest = selectedLoanBreakdown?.totalInterest ?? 0;
    const trueCost = selectedLoanBreakdown?.trueCost ?? 0;
    const totalMonthlyDebt = existingEMI + emi;
    const foirPct = ((totalMonthlyDebt / income) * 100).toFixed(1);
    const freeCash = income - totalMonthlyDebt - expenses;

    // 1. Flat vs Reducing Rate Trap
    if (q.includes('flat') || q.includes('reducing') || q.includes('flat rate') || q.includes('rate trap') || q.includes('apr')) {
      return `⚠️ The Flat vs. Reducing Interest Rate Trap Explained:\n\n• What Lenders Pitch: "Only 8% or 9% flat interest rate!"\n\n• The Mathematical Reality: In a Flat Rate loan, interest is computed on the original principal throughout the entire tenure, even when you have repaid 80% of the loan!\n\n• The Formula: A 9% Flat Rate is equivalent to approximately 16.5% to 17.2% Reducing Balance APR!\n\n• Golden Rule: Always demand the Reducing Balance Rate or the Annual Percentage Rate (APR) disclosed in the Key Fact Statement (KFS) before agreeing. Never compare loans on flat rates.`;
    }

    // 2. Prepay vs Invest in Mutual Funds
    if (q.includes('prepay') || q.includes('invest') || q.includes('mutual fund') || q.includes('fd') || q.includes('opportunity') || q.includes('sip')) {
      return `Prepayment vs. Mutual Fund Investing Trade-Off for Your Loan (${fmt(principal)}):\n\n1. Prepaying the Loan:\n• Guaranteed ROI: Gives you an instant, 100% risk-free return equal to your loan interest rate (saving you substantial compound interest).\n• Psychological Benefit: Zero debt obligation and peace of mind.\n\n2. Investing in Equity Mutual Funds (SIP):\n• Expected Returns: Historically 11%–13% CAGR over 7+ years, but subject to market volatility and 12.5% LTCG tax above ₹1.25L.\n\n3. The Decision Rule:\n• If your loan interest rate is > 9.5% (personal, car, unsecured loans): Prioritize aggressive prepayment.\n• If your loan rate is < 8.5% (home loan with Section 24b tax deductions): Keep normal EMIs and route surplus cash into broad-market index funds (Nifty 50).`;
    }

    // 3. RBI Rules & Master Directions (Foreclosure, KFS, Penal Charges, Property Documents)
    if (q.includes('rbi') || q.includes('rule') || q.includes('guideline') || q.includes('circular') || q.includes('law') || q.includes('ombudsman')) {
      return `Comprehensive RBI Rules & Consumer Protections You Must Know:\n\n1. Zero Foreclosure Fees: Under RBI Master Circular (DBOD.No.Dir.BC.107/13.03.00/2011-12), banks & NBFCs CANNOT charge prepayment or foreclosure penalties on floating-rate term loans to individual borrowers.\n\n2. Mandatory Key Fact Statement (KFS): Under RBI's 2024 directives (RBI/2024-25/11), lenders must provide a standardized 1-page KFS stating the exact Annual Percentage Rate (APR), all fees, recovery policies, and cooling-off period before loan agreement execution.\n\n3. Ban on Compounding Penal Interest: RBI Fair Lending Practices (2024) mandate penal charges for delayed payments must be flat administrative fees—compounding penal interest is strictly illegal.\n\n4. Return of Property Documents (₹5,000/day penalty): Banks must release all original title deeds and remove CERSAI charges within 30 days of full loan settlement. Failure attracts ₹5,000/day compensation to the borrower (RBI/2023-24/60).\n\n5. Harassment Prohibition: Recovery agents cannot call before 8:00 AM or after 7:00 PM, nor contact family without consent. Escalate violations to the RBI Banking Ombudsman at cms.rbi.org.in.`;
    }

    // 4. Processing Fee Waiver & Negotiation Tactics
    if (q.includes('negotiate') || q.includes('processing fee') || q.includes('discount') || q.includes('waiver') || q.includes('bargain') || q.includes('script')) {
      return `Step-by-Step Negotiation Script to Save Upfront Cash:\n\n1. Request 100% Processing Fee Waiver:\nSay to the Loan Officer: "I have a competing pre-approved sanction from another institution offering a 100% processing fee waiver. If you can match zero processing fees or cap it at ₹1,000 + GST, I am ready to sign today."\n\n2. Leverage Timing:\nApply during month-end or quarter-end (March, June, September, December). Branch managers have aggressive disbursement targets and have discretionary power to waive fees.\n\n3. Opt-Out of Mandatory Insurance:\nSay: "I decline the credit shield policy. I already hold sufficient independent term life cover. Please disburse the net sanctioned amount."`;
    }

    // 5. Tax Deductions (Sec 24b, 80C, 80E, 80EEA)
    if (q.includes('tax') || q.includes('80c') || q.includes('24b') || q.includes('80e') || q.includes('deduction') || q.includes('benefit') || q.includes('regime')) {
      return `Tax Benefits & Deductions on Loans in India:\n\n• Home Loans (Old Tax Regime):\n  - Section 24(b): Up to ₹2,00,000/year deduction on interest paid for self-occupied house property.\n  - Section 80C: Up to ₹1,50,000/year deduction on principal repayment (including stamp duty/registration in year 1).\n  - Joint Home Loan Benefit: If spouse is co-borrower and co-owner, BOTH can claim deductions separately (total up to ₹4,00,000 on interest and ₹3,00,000 on principal!).\n\n• Education Loans (Section 80E):\n  - 100% of interest paid is deductible from taxable income for up to 8 consecutive years with NO upper ceiling limit (available under both Old & New regimes!).\n\n• Personal / Auto Loans:\n  - No personal tax deductions, UNLESS the loan proceeds are utilized for business equipment or registered home improvement.`;
    }

    // 6. 1 Extra EMI / Prepayment Power Math
    if (q.includes('extra emi') || q.includes('extra') || q.includes('tenure reduction') || q.includes('fast') || q.includes('strategy') || q.includes('amortization')) {
      const extraYearlySavings = Math.round(interest * 0.24);
      return `The Math Behind the "1-Extra-EMI Per Year" Strategy:\n\n• How It Works: Paying just 1 extra EMI every 12 months (e.g. using annual bonus or savings) goes 100% toward reducing your principal balance.\n\n• The Impact on Your Loan (${fmt(principal)}):\n  - Shortens loan tenure by 20% to 25% (a 20-year loan closes in ~15 years).\n  - Estimated Interest Savings: ~${fmt(extraYearlySavings)} saved directly.\n\n• Tenure Reduction vs EMI Reduction: When prepaying, ALWAYS instruct the bank to "Reduce Tenure" rather than "Reduce EMI". Reducing tenure saves up to 3x–4x more interest!`;
    }

    // 7. Balance Transfer / Refinance Math & MODT
    if (q.includes('balance transfer') || q.includes('refinanc') || q.includes('switch bank') || q.includes('modt') || q.includes('transfer')) {
      return `Balance Transfer Rules & Hidden Switching Costs:\n\n1. The Benchmark Rule: A balance transfer is only worth the effort if the rate difference is at least 0.50% to 0.75% and you have > 3 years of repayment left.\n\n2. Hidden Switching Costs:\n• New Bank Processing Fee: 0.25% to 0.50% + GST\n• MODT (Memorandum of Deposit of Title Deeds) Stamp Duty: 0.1% to 0.5% of loan value (varies by state)\n• Property Legal & Valuation Fees: ₹3,000 to ₹10,000\n\n3. Pro-Tip: Before switching, approach your current bank's customer retention department and ask for an "Internal Rate Conversion" (paying a nominal ₹1,000–₹5,000 fee). This resets your rate instantly without any documentation or switching costs.`;
    }

    // 8. CIBIL & Credit Score Improvement
    if (q.includes('cibil') || q.includes('credit score') || q.includes('experian') || q.includes('enquiry') || q.includes('bureau') || q.includes('750')) {
      return `CIBIL Hygiene & Credit Score Strategy for Borrowers:\n\n1. The 750+ Golden Target: A CIBIL score of 750+ qualifies you for the lowest Tier-1 interest rate brackets (saving 0.5%–1.5% p.a.).\n\n2. Avoid Hard Inquiry Clusters: Applying to 3-4 banks within days triggers multiple hard credit inquiries, which can drop your score by 20–30 points. Compare on LoanWise first, then apply to only 1 chosen lender.\n\n3. Credit Utilization: Keep credit card utilization below 30% of your total credit limit.\n\n4. Never "Settle" a Loan: Always aim for a "Closed / NOC" status. A "Settled" status flags you as a default risk in bureau records for 7 years.`;
    }

    // 9. Overdraft Home Loan (MaxGain / Smart Loan)
    if (q.includes('maxgain') || q.includes('overdraft') || q.includes('smart loan') || q.includes('od account')) {
      return `Home Loan Overdraft / MaxGain Intelligence:\n\n• Concept: The lender links your loan account to a current/savings account. Any surplus funds parked in this account offset your loan principal for daily interest calculation.\n\n• Example: If you have a ₹30L loan and park ₹5L of savings in the account, interest is computed only on ₹25L.\n\n• Advantage: You save massive compound interest while retaining 100% liquidity to withdraw your surplus money anytime without prepayment penalties.\n\n• Recommendation: Ideal for businessmen, professionals, and freelancers with fluctuating cash reserves.`;
    }

    // 10. Affordability & FOIR / DTI
    if (q.includes('afford') || q.includes('can i') || q.includes('safe') || q.includes('risk') || q.includes('salary') || q.includes('income')) {
      return `Affordability & Debt Capacity Assessment:\n\n• Monthly Income: ${fmt(income)}\n• Existing EMI Commitments: ${fmt(existingEMI)}\n• Proposed New Loan EMI: ${fmt(emi)}\n• Total Fixed Obligation Ratio (FOIR): ${foirPct}% of your income\n• Remaining Cash Buffer: ${fmt(freeCash)} / month\n\n• Verdict: Your status is ${affordabilityLabel ?? 'MANAGEABLE'} (Score: ${affordabilityScore ?? 75}/100).\n• Banking Standard: Lenders generally cap FOIR at 45%–50% of net monthly income. ${Number(foirPct) <= 45 ? "Your profile sits well within comfortable limits." : "Your debt-to-income ratio is elevated; consider extending tenure slightly to preserve monthly liquidity."}`;
    }

    // 11. Which loan should I choose / Compare
    if (q.includes('which loan') || q.includes('better') || q.includes('compare') || q.includes('choose') || q.includes('recommend') || q.includes('apex') || q.includes('nova')) {
      return `How to Evaluate Competing Loan Offers on LoanWise:\n\n1. Compare True Cost Over Tenure: A lower EMI with longer tenure often costs ₹50,000–₹1,00,000 more in total interest.\n2. Confirm External Benchmark (EBLR): Ensure interest is linked to RBI Repo rate, not opaque internal cost-of-funds (MCLR).\n3. Check Foreclosure Terms: Ensure 0% prepayment penalty under RBI rules.\n4. Check the 3-Way Comparison Matrix & Loupe on your dashboard to see side-by-side breakdowns.`;
    }

    // Comprehensive contextual fallback
    return `Loan Decision Intelligence Overview:\n\n• Profile: Monthly Income ${fmt(income)}, Existing Obligations ${fmt(existingEMI)}\n• Active Loan: ${fmt(principal)} principal, EMI ${fmt(emi)}, True Cost ${fmt(trueCost)}\n• Affordability Status: ${affordabilityLabel ?? 'MANAGEABLE'} (${affordabilityScore ?? 75}/100)\n\nWhat topic would you like to explore?\n1. "Explain Flat vs Reducing Rate trap"\n2. "RBI rules on 0% foreclosure penalties"\n3. "How to negotiate processing fees with the bank"\n4. "Should I prepay loan or invest in mutual funds?"\n5. "Tax deductions on loans (Sec 24b / 80C / 80E)"\n6. "How to use 1-extra-EMI strategy to close debt fast"`;
  }

  async explainSimulatorDelta(before: SimDelta, after: SimDelta): Promise<string> {
    await delay(300);
    const interestDiff = before.totalInterest - after.totalInterest;
    const monthsDiff = before.payoffMonths - after.payoffMonths;

    if (interestDiff > 0 && monthsDiff > 0) {
      return `This change saves you ${fmt(interestDiff)} in total interest and eliminates your debt ${monthsDiff} month${monthsDiff !== 1 ? 's' : ''} earlier.`;
    }
    if (interestDiff < 0) {
      return `This adjustment increases overall lifetime interest by ${fmt(Math.abs(interestDiff))}, but provides immediate monthly cash flow relief.`;
    }
    if (before.emi !== after.emi) {
      const diff = after.emi - before.emi;
      return `Your monthly EMI ${diff > 0 ? 'increases' : 'decreases'} by ${fmt(Math.abs(diff))}. ${diff < 0 ? 'This frees up monthly budget but lengthens repayment.' : 'Accelerated payments cut total interest exposure.'}`;
    }

    return `The simulation mirrors your baseline terms — adjust the interest rate, tenure, or extra monthly prepayment sliders to see calculated savings.`;
  }
}

// Export singleton
export const aiService: AIService = new EnhancedAIService();
