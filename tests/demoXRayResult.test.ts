import { describe, expect, it } from 'vitest';
import { calculateLoanBreakdown } from '../src/engine/financialEngine';
import { DEMO_LENDERS } from '../src/engine/demoData';
import { createDemoXRayResult } from '../src/ai/demoXRayResult';

describe('createDemoXRayResult', () => {
  it('marks the report as a sample and derives every loan metric from the financial engine', () => {
    const result = createDemoXRayResult();
    const expected = calculateLoanBreakdown(DEMO_LENDERS[0].input);

    expect(result.source).toBe('sample');
    expect(result.extractionEngine).toBe('sample_data');
    expect(result.extractedFields.principal.value).toBe(DEMO_LENDERS[0].input.principal);
    expect(result.extractedFields.annualRate.value).toBe(DEMO_LENDERS[0].input.annualRate);
    expect(result.extractedFields.tenureMonths.value).toBe(DEMO_LENDERS[0].input.tenureMonths);
    expect(result.extractedFields.emi.value).toBe(expected.emi);
    expect(result.extractedFields.disclosedAprPct.value).toBe(expected.effectiveAprPct);
    expect(result.computedMetrics.computedEmi).toBe(expected.emi);
    expect(result.computedMetrics.computedNominalAprPct).toBe(expected.nominalAprPct);
    expect(result.computedMetrics.computedEffectiveAprPct).toBe(expected.effectiveAprPct);
    expect(result.computedMetrics.netDisbursed).toBe(expected.netDisbursed);
    expect(result.warnings.some((warning) => /sample/i.test(warning))).toBe(true);
  });
});
