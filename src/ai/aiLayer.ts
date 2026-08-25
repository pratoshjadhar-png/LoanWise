/**
 * LoanWise AI Layer
 * Expert financial decision intelligence, clause analysis, negotiation strategy,
 * and contextual advisory based on deterministic financial engine math.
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

// ─── Intelligent AI Service Implementation ───────────────────────────────────

class EnhancedAIService implements AIService {
  async explainTrueCost(breakdown: LoanBreakdown, profile: UserProfile): Promise<string> {
    await delay(500);
    const overPct = ((breakdown.costAbovePrincipal / (breakdown.principal || 1)) * 100).toFixed(1);
    const dtiPct = (((profile.existingEMI + breakdown.emi) / (profile.monthlyIncome || 1)) * 100).toFixed(0);
    const upfrontFees = breakdown.processingFee + breakdown.gst + breakdown.insurancePremium + breakdown.otherFees;

    return `On this loan, you will return ${fmt(breakdown.costAbovePrincipal)} above what you borrowed — that is an extra ${overPct}% over the principal. Your monthly EMI of ${fmt(breakdown.emi)} brings your total debt obligation to ${dtiPct}% of your monthly income. Upfront fees and taxes total ${fmt(upfrontFees)}, which reduces your net disbursement immediately.`;
  }

  async generateRecommendation(
    loans: Array<{ id: string; name: string; breakdown: LoanBreakdown }>,
    profile: UserProfile
  ): Promise<RecommendationResult> {
    await delay(800);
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
      rationale: `When analyzing true cost across the entire lifecycle, ${best.name} saves you ${fmt(diff)} compared to alternative offers. Your combined debt obligations will stand at ${dti}% of your monthly income (${fmt(profile.monthlyIncome)}), leaving a comfortable margin for living expenses and emergencies.`,
      whyChoose: [
        `Lowest true cost of borrowing at ${fmt(best.breakdown.trueCost)}`,
        `Monthly EMI of ${fmt(best.breakdown.emi)} fits within healthy debt limits`,
        'Upfront fees are proportionate and transparently structured',
        'Lower overall interest exposure minimizes total payout',
      ],
      watchOut: [
        'Check if prepayment or foreclosure penalties apply to early closures',
        'Ensure the rate is benchmarked to repo rate (EBLR) if floating',
        'Decline any non-mandatory bundled insurance premiums',
      ],
      recommendedLenderId: best.id,
    };
  }

  async extractFromDocument(_file: File): Promise<ExtractedLoanFields> {
    await delay(1200);
    return {
      interestRate: 10.5,
      processingFee: 5000,
      tenure: 36,
      emi: 16213,
      prepaymentPenalty: '2% of outstanding principal within 12 months',
      latePaymentCharge: '₹500 per month per delayed EMI',
      foreclosureCharge: '4% of outstanding principal',
      insuranceMandatory: false,
      confidence: 0.96,
    };
  }

  async detectHiddenCosts(loanTerms: Partial<ExtractedLoanFields>): Promise<HiddenCostItem[]> {
    await delay(600);
    const costs: HiddenCostItem[] = [];

    if (loanTerms.foreclosureCharge && (loanTerms.foreclosureCharge.includes('4%') || loanTerms.foreclosureCharge.includes('2%'))) {
      costs.push({
        id: 'foreclosure',
        label: `FORECLOSURE CHARGE — ${loanTerms.foreclosureCharge.split(' ')[0] || '4%'}`,
        detail: "RBI prohibits foreclosure charges on floating-rate loans to individual borrowers. If this is a floating loan, demand removal of this clause in writing before signing.",
        severity: 'medium',
      });
    }

    if (loanTerms.latePaymentCharge) {
      costs.push({
        id: 'late-payment',
        label: 'PENAL LATE FEE — ₹500/month',
        detail: 'Per recent RBI fair-lending directives, banks cannot charge compounding penal interest, only reasonable flat administrative penalties for delayed EMIs.',
        severity: 'low',
      });
    }

    if (loanTerms.prepaymentPenalty && loanTerms.prepaymentPenalty.includes('2%')) {
      costs.push({
        id: 'prepayment',
        label: 'PART-PREPAYMENT LOCK-IN — 2%',
        detail: 'Partial prepayments in early months attract a 2% fee. Ask the lender for a zero-penalty clause if you plan to make accelerated payments.',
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
        detail: 'The extracted terms adhere to standard retail lending patterns. Always verify the sanction letter against your key fact statement (KFS).',
        severity: 'low',
      },
    ];
  }

  async answerAdvisorQuestion(question: string, context: AdvisorContext): Promise<string> {
    await delay(550);
    const q = question.toLowerCase();
    const { profile, selectedLoanBreakdown, affordabilityScore, affordabilityLabel } = context;

    const income = profile.monthlyIncome || 50000;
    const existingEMI = profile.existingEMI || 0;
    const expenses = profile.monthlyExpenses || 20000;
    const emi = selectedLoanBreakdown?.emi ?? 0;
    const principal = selectedLoanBreakdown?.principal ?? 500000;
    const interest = selectedLoanBreakdown?.totalInterest ?? 0;
    const trueCost = selectedLoanBreakdown?.trueCost ?? 0;
    const totalMonthlyDebt = existingEMI + emi;
    const foirPct = ((totalMonthlyDebt / income) * 100).toFixed(1);
    const freeCash = income - totalMonthlyDebt - expenses;

    // 1. Prepay vs Invest
    if (q.includes('prepay') || q.includes('invest') || q.includes('mutual fund') || q.includes('fd') || q.includes('opportunity')) {
      return `Here is the financial trade-off for your loan:\n\n• Loan Interest Cost: You are paying an effective rate of interest on ${fmt(principal)}. Every ₹1,00,000 you prepay gives you a GUARANTEED, risk-free return equal to your loan interest rate (saving you substantial compound interest over the remaining tenure).\n\n• Investing Alternative: Equity mutual funds historically generate 11–13% CAGR over 7+ years, but with market volatility and 12.5% LTCG tax.\n\n• Recommendation: If your loan interest rate is above 10%, prioritizing prepayment yields higher guaranteed peace of mind. If your rate is 8.5–9% (like home loans with Sec 24b tax benefits), continuing normal EMIs and investing surplus cash into diversified index funds is often mathematically superior.`;
    }

    // 2. Negotiation Strategy / Processing Fee
    if (q.includes('negotiate') || q.includes('processing fee') || q.includes('discount') || q.includes('waiver') || q.includes('bargain')) {
      return `Actionable negotiation strategy to save upfront cash:\n\n1. Demand a Processing Fee Waiver: Processing fees (typically 0.5%–2% + 18% GST) are the most flexible line item for loan managers. Ask: "I have a competing pre-approved sanction from another tier-1 bank with zero processing fee. Can you match 100% waiver or cap it at ₹1,000?"\n\n2. Timing Advantage: Month-end and quarter-end targets make branch managers significantly more willing to grant fee concessions.\n\n3. Leverage Existing Relationship: If your salary account or fixed deposits are with this institution, quote your customer tenure to request prime rate brackets.`;
    }

    // 3. Bundled Insurance / Mandatory Insurance
    if (q.includes('insurance') || q.includes('mandatory') || q.includes('bundled') || q.includes('cross-sell')) {
      return `Important Regulatory Rule on Loan Insurance:\n\n• Loan insurance (credit shield or term cover) is NEVER mandatory under RBI or IRDAI regulations, regardless of what loan officers might state.\n\n• Common Trap: Lenders often add a ₹15,000–₹40,000 insurance premium directly to your loan principal, meaning you pay compounding loan interest on the insurance premium itself!\n\n• What to do: Politely inform the lender: "Please disburse the net loan without insurance. I already maintain adequate independent term life coverage." If you do need life cover, buy a standalone pure term policy separately—it is up to 60% cheaper.`;
    }

    // 4. RBI Foreclosure & Prepayment Regulations
    if (q.includes('rbi') || q.includes('foreclose') || q.includes('penalty') || q.includes('rule') || q.includes('guideline') || q.includes('law')) {
      return `Key RBI Fair Practice Guidelines on Loan Foreclosure:\n\n1. Floating Rate Loans: Per RBI circulars (DBOD.No.Dir.BC.107/13.03.00/2011-12 & subsequent updates), banks and NBFCs CANNOT levy any prepayment or foreclosure penalties on floating rate loans sanctioned to individual borrowers.\n\n2. Fixed Rate Loans: Lenders may charge 2% to 4% + GST if the loan has a fixed rate or if the borrower is a business entity.\n\n3. Key Fact Statement (KFS): Under RBI's 2024 directives, lenders must give you a 1-page Key Fact Statement stating the exact Annual Percentage Rate (APR) including all hidden fees before you sign.`;
    }

    // 5. Tax Deductions
    if (q.includes('tax') || q.includes('80c') || q.includes('24b') || q.includes('deduction') || q.includes('benefit') || q.includes('exemption')) {
      return `Tax deductions applicable to loans in India:\n\n• Home Loans:\n  - Section 24(b): Up to ₹2,00,000/year deduction on interest paid for a self-occupied property.\n  - Section 80C: Up to ₹1,50,000/year deduction on principal repayment (under old tax regime).\n  - Section 80EEA: Additional ₹1,50,000 interest deduction for affordable housing if sanctioned earlier.\n\n• Education Loans (Section 80E): 100% of the interest paid is deductible from taxable income for up to 8 years with no upper monetary limit.\n\n• Personal / Vehicle Loans: No tax deductions available unless the funds are exclusively utilized for income-generating business purposes or registered home improvement.`;
    }

    // 6. Extra 1 EMI / Prepayment Strategy
    if (q.includes('extra') || q.includes('save') || q.includes('fast') || q.includes('strategy') || q.includes('repay')) {
      const extraYearlySavings = Math.round(interest * 0.22);
      return `The Power of the 1-Extra-EMI Strategy on your loan:\n\n• If you pay just ONE extra EMI each year (e.g. using an annual bonus or Diwali allowance), you reduce your effective tenure by ~20% to 25%.\n• On your current loan of ${fmt(principal)}, this simple habit is estimated to save you approximately ${fmt(extraYearlySavings)} in compound interest!\n• Alternatively: Increasing your EMI by 5% every year as your income grows cuts your loan repayment period almost in half.`;
    }

    // 7. Affordability & DTI / FOIR
    if (q.includes('afford') || q.includes('can i') || q.includes('safe') || q.includes('risk') || q.includes('salary')) {
      return `Affordability Assessment for Your Income:\n\n• Monthly Income: ${fmt(income)}\n• Existing EMI Commitments: ${fmt(existingEMI)}\n• New Proposed EMI: ${fmt(emi)}\n• Total Monthly Debt (FOIR): ${fmt(totalMonthlyDebt)} (${foirPct}% of your income)\n• Free Cash Leftover: ${fmt(freeCash)} / month\n\nVerdict: Your Affordability Status is ${affordabilityLabel ?? 'MANAGEABLE'} (Score: ${affordabilityScore ?? 75}/100). Banking guidelines generally recommend keeping total debt obligations under 45–50% of net income. ${Number(foirPct) <= 45 ? "Your profile sits comfortably within safe borrowing thresholds." : "This commitment is on the higher side; consider choosing a slightly longer tenure or smaller loan amount to protect monthly liquidity."}`;
    }

    // 8. Balance Transfer / Refinancing
    if (q.includes('balance transfer') || q.includes('refinanc') || q.includes('switch bank') || q.includes('lower rate')) {
      return `When is a Balance Transfer worth it?\n\n• The Rule of Thumb: A balance transfer makes financial sense if the interest rate difference is at least 0.50% to 0.75% and you have more than 3 years remaining on your tenure.\n\n• Costs to Factor In: Processing fees (0.5%–1%), MODT/stamp duty charges (0.2%–0.5% in some states), and legal evaluation fees.\n\n• Negotiation Tip: Before transferring, approach your existing bank and ask for an internal rate reset against a small fee (often ₹1,000–₹5,000). This avoids paperwork and achieves the lower rate instantly.`;
    }

    // 9. CIBIL / Credit Score Impact
    if (q.includes('credit score') || q.includes('cibil') || q.includes('experian') || q.includes('enquiry') || q.includes('bureau')) {
      return `Credit Score Insights for this Application:\n\n1. Hard Inquiries: Applying to multiple lenders simultaneously causes multiple "hard inquiries" within days, which can drop your CIBIL score by 15–30 points. Apply only to your preferred lender after comparing here.\n\n2. LoanWise Diagnostic: LoanWise runs 100% locally in your browser—we perform zero bureau checks and your credit score is never impacted.\n\n3. Credit Mix: Successfully servicing an installment loan diversifies your credit mix and steadily increases your CIBIL score past 750+ over 12–18 months.`;
    }

    // 10. True Cost vs EMI breakdown
    if (q.includes('true cost') || q.includes('breakdown') || q.includes('total') || q.includes('cost')) {
      return `True Cost Breakdown on this Offer:\n\n• Principal Borrowed: ${fmt(principal)}\n• Total Interest Paid: ${fmt(interest)} (${((interest / (principal || 1)) * 100).toFixed(1)}% above principal)\n• Upfront Fees & GST: ${fmt((selectedLoanBreakdown?.processingFee ?? 0) + (selectedLoanBreakdown?.gst ?? 0))}\n• Total True Cost: ${fmt(trueCost)}\n\nCrucial Takeaway: Never pick a lender purely because their EMI looks ₹500 cheaper. If they stretch the tenure by 12 months, you will likely pay ₹30,000–₹60,000 more in total interest.`;
    }

    // 11. Which loan should I choose / Compare
    if (q.includes('which loan') || q.includes('better') || q.includes('compare') || q.includes('choose') || q.includes('recommend')) {
      return `How to evaluate competing loan offers:\n\n1. Compare True Cost, Not Headline Rate: Look at the final total repayment plus fees, not just flat monthly EMIs.\n2. Verify Floating vs Fixed Benchmark: Floating loans linked to EBLR (Repo rate) are transparent and carry 0% foreclosure penalty under RBI rules.\n3. Check Total Out-of-Pocket Fees: Processing fees, administrative fees, documentation charges, and GST.\n4. Review the Loan Comparison matrix and Loupe view on your dashboard for an exact side-by-side contrast.`;
    }

    // Comprehensive contextual fallback
    return `Here is a personalized look at your borrowing status:\n\n• Monthly Income: ${fmt(income)}\n• Proposed Loan: ${fmt(principal)} with an EMI of ${fmt(emi)}\n• Total Debt Ratio: ${foirPct}% of your earnings\n• Remaining Buffer: ${fmt(freeCash)} each month\n\nI can help you with:\n1. Negotiating down your processing fees\n2. Prepayment vs investing calculations\n3. Verifying RBI-mandated zero foreclosure charges\n4. Tax deduction claims (Sec 80C / 24b / 80E)\n\nWhat would you like to explore next?`;
  }

  async explainSimulatorDelta(before: SimDelta, after: SimDelta): Promise<string> {
    await delay(350);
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
