import { calculateLoanBreakdown } from '../engine/financialEngine';
import { DEMO_LENDERS } from '../engine/demoData';
import type { DocumentXRayResult } from './documentPipeline';

/** Builds a clearly synthetic X-Ray report from the same deterministic demo loan used elsewhere. */
export function createDemoXRayResult(): DocumentXRayResult {
  const lender = DEMO_LENDERS[0];
  const input = lender.input;
  const breakdown = calculateLoanBreakdown(input);

  return {
    source: 'sample',
    docId: `XRAY-DEMO-${Date.now()}`,
    fileName: 'Apex_Bank_Sample_KFS.pdf',
    fileSizeBytes: 0,
    docType: 'sanction_letter',
    docTypeConfidence: 1,
    pageCount: 2,
    piiRedactionCount: 0,
    pages: [
      {
        pageNumber: 1,
        text: `FICTIONAL SAMPLE — ${lender.name}. Principal ₹${input.principal}; rate ${input.annualRate}% p.a.; tenure ${input.tenureMonths} months; EMI ₹${breakdown.emi}; processing fee ₹${input.processingFee}; GST ₹${input.gst}.`,
      },
      {
        pageNumber: 2,
        text: 'FICTIONAL SAMPLE — Example foreclosure and prepayment clauses only. Verify terms in your own KFS.',
      },
    ],
    extractedFields: {
      principal: { value: input.principal, pageNumber: 1, confidence: 'H' },
      annualRate: { value: input.annualRate, pageNumber: 1, confidence: 'H' },
      tenureMonths: { value: input.tenureMonths, pageNumber: 1, confidence: 'H' },
      emi: { value: breakdown.emi, pageNumber: 1, confidence: 'H' },
      processingFee: { value: input.processingFee, pageNumber: 1, confidence: 'H' },
      gst: { value: input.gst, pageNumber: 1, confidence: 'H' },
      rateType: { value: input.rateType ?? null, pageNumber: 1, confidence: 'H' },
      lenderName: { value: lender.name, pageNumber: 1, confidence: 'H' },
      insurancePremium: { value: input.insurancePremium ?? 0, pageNumber: 1, confidence: 'H' },
      disclosedAprPct: { value: breakdown.effectiveAprPct, pageNumber: 1, confidence: 'H' },
      benchmark: { value: input.benchmark ?? null, pageNumber: 1, confidence: 'H' },
      foreclosureClause: { value: '0% (fictional example)', pageNumber: 2, confidence: 'H' },
      prepaymentClause: { value: '0% (fictional example)', pageNumber: 2, confidence: 'H' },
      penalChargeClause: { value: 'Not specified in this sample', pageNumber: 2, confidence: 'H' },
      sanctionDate: { value: input.sanctionDate ?? null, pageNumber: 1, confidence: 'H' },
    },
    computedMetrics: {
      computedEffectiveAprPct: breakdown.effectiveAprPct,
      computedNominalAprPct: breakdown.nominalAprPct,
      computedEmi: breakdown.emi,
      netDisbursed: breakdown.netDisbursed,
    },
    clauses: [
      {
        id: 'sample-repayment',
        clauseNumber: 'SAMPLE-1',
        title: 'Repayment Schedule',
        snippet: `Illustration only: ${input.tenureMonths} monthly installments.`,
        plainExplanation: 'Fictional sample wording; this is not a review of a real agreement.',
        ruleCitation: 'Sample only — verify against your own KFS and current applicable rules.',
        riskLevel: 'low',
        pageNumber: 1,
      },
      {
        id: 'sample-foreclosure',
        clauseNumber: 'SAMPLE-2',
        title: 'Foreclosure Policy',
        snippet: '0% foreclosure (fictional example).',
        plainExplanation: 'Example wording only. Check your own loan terms before acting.',
        ruleCitation: 'Sample only — verify against your own KFS and current applicable rules.',
        riskLevel: 'low',
        pageNumber: 2,
      },
    ],
    inconsistencies: [],
    warnings: ['Fictional sample only — values do not represent a real lender offer.'],
    extractionEngine: 'sample_data',
    requiresUserConfirmation: true,
  };
}
