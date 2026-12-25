/**
 * LOANLY AI Layer Facade
 * Connects the deterministic financial engine, Hybrid RAG, Document Intelligence Pipeline,
 * and Grounded Assistant while maintaining clean compatibility across UI components.
 */

import {
  calculateAffordability,
  formatINR,
  LENDER_RED_FLAG_LIBRARY,
  type LoanBreakdown,
  type UserProfile,
} from '../engine/financialEngine';
import { analyzeLoanDocument, type DocumentXRayResult } from './documentPipeline';
import { loanAssistant, type AssistantResponse } from './loanAssistant';

export interface HiddenCostItem {
  id: string;
  label: string;
  detail: string;
  severity: 'low' | 'medium' | 'high';
}

export interface RecommendationResult {
  verdict: string;
  rationale: string;
  whyChoose: string[];
  watchOut: string[];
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
  confidence: number;
  docId?: string;
  docType?: string;
  lenderName?: string;
  pageCount?: number;
  xrayResult?: DocumentXRayResult;
}

export interface AdvisorContext {
  profile: UserProfile;
  selectedLoanName?: string;
  selectedLoanBreakdown?: LoanBreakdown;
  affordabilityScore?: number;
  affordabilityLabel?: string;
  language?: 'en' | 'hi';
}

export interface SimDelta {
  emi: number;
  totalInterest: number;
  payoffMonths: number;
  trueCost: number;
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
  answerAdvisorStructured(question: string, context: AdvisorContext): Promise<AssistantResponse>;
  explainSimulatorDelta(before: SimDelta, after: SimDelta): Promise<string>;
}

class GroundedAIService implements AIService {
  async explainTrueCost(breakdown: LoanBreakdown, profile: UserProfile): Promise<string> {
    const overPct = ((breakdown.costAbovePrincipal / (breakdown.principal || 1)) * 100).toFixed(1);
    const dtiPct = (((profile.existingEMI + breakdown.emi) / (profile.monthlyIncome || 1)) * 100).toFixed(0);
    const upfrontFees = breakdown.processingFee + breakdown.gst + breakdown.insurancePremium + breakdown.otherFees;

    return `On this offer, you repay ${formatINR(breakdown.costAbovePrincipal)} (+${overPct}%) above the ${formatINR(breakdown.principal)} borrowed. Your ${formatINR(breakdown.emi)}/mo EMI brings total debt obligations to ${dtiPct}% of monthly income. Upfront fees and 18% GST total ${formatINR(upfrontFees)}, leaving net disbursal at ${formatINR(breakdown.netDisbursed)} (${breakdown.nominalAprPct}% nominal APR / ${breakdown.effectiveAprPct}% effective annual APR).`;
  }

  async generateRecommendation(
    loans: Array<{ id: string; name: string; breakdown: LoanBreakdown }>,
    profile: UserProfile
  ): Promise<RecommendationResult> {
    if (!loans.length) {
      return {
        verdict: 'No offers loaded to compare.',
        rationale: 'Add at least two loan offers to generate a deterministic cost comparison.',
        whyChoose: [],
        watchOut: [],
        recommendedLenderId: '',
      };
    }

    const sorted = [...loans].sort((a, b) => a.breakdown.trueCost - b.breakdown.trueCost);
    const best = sorted[0];
    const second = sorted[1];
    const diff = second ? second.breakdown.trueCost - best.breakdown.trueCost : 0;
    const aff = calculateAffordability(profile, best.breakdown.emi);
    const dti = (aff.debtToIncomeRatio * 100).toFixed(1);

    return {
      verdict: `Based on your inputs, ${best.name} has the lowest true cost.`,
      rationale: `${best.name} totals ${formatINR(best.breakdown.trueCost)} (${best.breakdown.nominalAprPct}% nominal APR)${second ? ` — ${formatINR(diff)} less total payout than ${second.name}` : ''}. Total obligations sit at ${dti}% of your ${formatINR(profile.monthlyIncome)} monthly income (${aff.label}). Always verify final terms in the lender's KFS.`,
      whyChoose: [
        `Lowest modeled true cost at ${formatINR(best.breakdown.trueCost)} (${best.breakdown.nominalAprPct}% nominal APR)`,
        `Monthly EMI of ${formatINR(best.breakdown.emi)} leaves ${formatINR(aff.remainingCash)} after obligations & expenses`,
        `Net disbursed capital after upfront fees & GST: ${formatINR(best.breakdown.netDisbursed)}`,
      ],
      watchOut: [
        'RBI 2025 Directions guarantee 0% foreclosure fees on floating individual non-business loans from 1 Jan 2026',
        'After the 4 Dec 2026 repo hike (6.00%), ask your lender for an EMI vs tenure choice at benchmark reset',
        'Verify every third-party insurance or documentation fee is itemized in the Key Fact Statement (KFS)',
      ],
      recommendedLenderId: best.id,
    };
  }

  async extractFromDocument(file: File): Promise<ExtractedLoanFields> {
    const xray = await analyzeLoanDocument(file);
    const f = xray.extractedFields;
    const fallbackEmi = xray.computedMetrics.computedEmi ?? f.emi.value ?? 0;

    return {
      interestRate: f.annualRate.value ?? 0,
      processingFee: f.processingFee.value ?? 0,
      tenure: f.tenureMonths.value ?? 0,
      emi: f.emi.value ?? fallbackEmi,
      prepaymentPenalty: f.prepaymentClause.value ?? 'Not detected in extracted text — verify KFS',
      latePaymentCharge: f.penalChargeClause.value ?? 'Not detected — confirm flat penal charge only',
      foreclosureCharge: f.foreclosureClause.value ?? 'Not detected — 0% on floating individual loans',
      insuranceMandatory: Boolean(f.insurancePremium.value && f.insurancePremium.value > 0),
      confidence: xray.docTypeConfidence,
      docId: xray.docId,
      docType: xray.docType,
      lenderName: f.lenderName.value ?? undefined,
      pageCount: xray.pageCount,
      xrayResult: xray,
    };
  }

  async detectHiddenCosts(loanTerms: Partial<ExtractedLoanFields>): Promise<HiddenCostItem[]> {
    const items: HiddenCostItem[] = [];
    const fc = (loanTerms.foreclosureCharge || '').toLowerCase();
    const prepay = (loanTerms.prepaymentPenalty || '').toLowerCase();

    if (/[1-9]\s*%/.test(fc)) {
      items.push({
        id: 'foreclosure',
        label: `FORECLOSURE CHARGE DETECTED (${loanTerms.foreclosureCharge})`,
        detail: `${LENDER_RED_FLAG_LIBRARY[0].plainDescription} [${LENDER_RED_FLAG_LIBRARY[0].ruleCitation}]`,
        severity: 'high',
      });
    }

    if (/[1-9]\s*%/.test(prepay)) {
      items.push({
        id: 'prepayment',
        label: `PREPAYMENT RESTRICTION (${loanTerms.prepaymentPenalty})`,
        detail: 'Check rate type: floating individual non-business loans from 1 Jan 2026 cannot be charged prepayment penalties.',
        severity: 'medium',
      });
    }

    if (loanTerms.insuranceMandatory) {
      items.push({
        id: 'insurance',
        label: 'INSURANCE PREMIUM DETECTED',
        detail: LENDER_RED_FLAG_LIBRARY[1].plainDescription,
        severity: 'high',
      });
    }

    if (loanTerms.latePaymentCharge && /compound|interest/i.test(loanTerms.latePaymentCharge)) {
      items.push({
        id: 'penal',
        label: 'PENAL INTEREST WORDING DETECTED',
        detail: LENDER_RED_FLAG_LIBRARY[2].plainDescription,
        severity: 'high',
      });
    }

    if (items.length === 0) {
      items.push({
        id: 'kfs-verify',
        label: 'VERIFY KFS ITEMIZATION BEFORE SIGNING',
        detail: 'No illegal penalty patterns detected in parsed fields. Confirm your KFS remains valid for >=3 working days and all fees appear in APR.',
        severity: 'low',
      });
    }

    return items;
  }

  async answerAdvisorQuestion(question: string, context: AdvisorContext): Promise<string> {
    const resp = await this.answerAdvisorStructured(question, context);
    return resp.answer;
  }

  async answerAdvisorStructured(question: string, context: AdvisorContext): Promise<AssistantResponse> {
    return loanAssistant.ask(question, context);
  }

  async explainSimulatorDelta(before: SimDelta, after: SimDelta): Promise<string> {
    const interestDiff = before.totalInterest - after.totalInterest;
    const monthsDiff = before.payoffMonths - after.payoffMonths;

    if (interestDiff > 0 && monthsDiff > 0) {
      return `Deterministic proof: this adjustment saves ${formatINR(interestDiff)} in interest and cuts ${monthsDiff} month${monthsDiff !== 1 ? 's' : ''} off your payoff timeline.`;
    }
    if (interestDiff < 0) {
      return `This adjustment adds ${formatINR(Math.abs(interestDiff))} in lifetime interest in exchange for changing monthly EMI from ${formatINR(before.emi)} to ${formatINR(after.emi)}.`;
    }
    if (before.emi !== after.emi) {
      const diff = after.emi - before.emi;
      return `Monthly EMI ${diff > 0 ? 'rises' : 'drops'} by ${formatINR(Math.abs(diff))} (to ${formatINR(after.emi)}).`;
    }

    return `Simulation matches baseline terms (${formatINR(after.emi)}/mo, total interest ${formatINR(after.totalInterest)}).`;
  }
}

export const aiService: AIService = new GroundedAIService();
