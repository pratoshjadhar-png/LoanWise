import { describe, it, expect } from 'vitest';
import {
  calculateAffordability,
  calculateAPR,
  calculateEducationMoratorium,
  calculateEMI,
  calculateGoldLoanLTV,
  calculateLoanBreakdown,
  calculateLoanlyFitScore,
  calculatePrepaymentImpact,
  calculateRateShockAndTenureExtension,
  calculateRateShockStressTest,
  calculateRefinanceComparison,
  calculateXIRR,
  evaluateForeclosureLegality,
  simulateLifeEvents,
} from '../src/engine/financialEngine';
import { DEMO_LENDERS, DEMO_PROFILE } from '../src/engine/demoData';

describe('LOANLY Deterministic Financial Engine — Golden Tests (Section 9)', () => {
  it('matches exact EMI, total repaid, and interest for ₹5L golden cases', () => {
    const caseA = calculateLoanBreakdown({
      principal: 500000,
      annualRate: 10.5,
      tenureMonths: 36,
      processingFee: 5000,
      gst: 900,
    });
    expect(caseA.emi).toBe(16251);
    expect(caseA.totalRepayment).toBe(585044);
    expect(caseA.totalInterest).toBe(85044);
    expect(caseA.trueCost).toBe(590944);

    const caseB = calculateLoanBreakdown({
      principal: 500000,
      annualRate: 11.2,
      tenureMonths: 48,
      processingFee: 12000,
      gst: 2160,
    });
    expect(caseB.emi).toBe(12971);
    expect(caseB.totalRepayment).toBe(622626);
    expect(caseB.totalInterest).toBe(122626);
    expect(caseB.trueCost).toBe(636786);

    const caseC = calculateLoanBreakdown({
      principal: 500000,
      annualRate: 10.9,
      tenureMonths: 60,
      processingFee: 7500,
      gst: 1350,
    });
    expect(caseC.emi).toBe(10846);
    expect(caseC.totalRepayment).toBe(650778);
    expect(caseC.totalInterest).toBe(150778);
    expect(caseC.trueCost).toBe(659628);
  });

  it('matches exact EMI for ₹50L 240-month home loan benchmarks (Section 9)', () => {
    expect(calculateEMI(5000000, 8.0, 240)).toBe(41822);
    expect(calculateEMI(5000000, 8.5, 240)).toBe(43391);
    expect(calculateEMI(5000000, 9.0, 240)).toBe(44986);
    expect(calculateEMI(5000000, 8.6, 240)).toBe(43708);
    expect(calculateEMI(5000000, 9.25, 240)).toBe(45793);
  });

  it('computes IRR-based nominal & effective APR accurately (Section 2.6)', () => {
    // ₹5L, 12% nominal, 36m, 1.5% processing fee (₹7,500) -> 13.05% nominal / 13.86% effective
    const withoutGst = calculateAPR(500000, 12, 36, 7500);
    expect(withoutGst.netDisbursed).toBe(492500);
    expect(withoutGst.nominalAnnualAprPct).toBeCloseTo(13.05, 1);
    expect(withoutGst.effectiveAnnualAprPct).toBeCloseTo(13.86, 1);

    // With 18% GST on fee (₹8,850) -> 13.25% nominal / 14.08% effective
    const withGst = calculateAPR(500000, 12, 36, 7500 * 1.18);
    expect(withGst.netDisbursed).toBe(491150);
    expect(withGst.nominalAnnualAprPct).toBeCloseTo(13.25, 1);
    expect(withGst.effectiveAnnualAprPct).toBeCloseTo(14.08, 1);
  });

  it('computes silent tenure extension and EMI step-up accurately (Section 1 & 9)', () => {
    const impact = calculateRateShockAndTenureExtension({
      principal: 5000000,
      initialRatePct: 8.0,
      initialTenureMonths: 240,
      elapsedMonths: 36,
      newRatePct: 8.75,
    });
    expect(impact.originalEmi).toBe(41822);
    expect(impact.outstandingAfterElapsed).toBeGreaterThanOrEqual(4655900);
    expect(impact.outstandingAfterElapsed).toBeLessThanOrEqual(4655920);
    expect(impact.remainingOriginalMonths).toBe(204);
    expect(impact.extendedRemainingMonths).toBe(230);
    expect(impact.addedMonths).toBe(26);
    expect(impact.newEmiIfTenureHeld).toBe(43928);
  });

  it('computes XIRR accurately for irregular dated cash flows', () => {
    const xirr = calculateXIRR([
      { amount: -100000, date: new Date('2026-01-01') },
      { amount: 112000, date: new Date('2027-01-01') },
    ]);
    expect(xirr).toBeCloseTo(12.0, 1);
  });
});

describe('RBI 2025/2026 Rulebook Compliance & Specialized Calculators', () => {
  it('enforces 0% foreclosure on floating individual non-business loans from Jan 2026', () => {
    const illegalCheck = evaluateForeclosureLegality({
      rateType: 'floating',
      borrowerType: 'individual_non_business',
      sanctionDate: '2026-06-01',
      foreclosurePct: 4,
      disclosedInKfs: true,
      outstandingPrincipal: 450000,
    });
    expect(illegalCheck.violationDetected).toBe(true);
    expect(illegalCheck.allowableFeeInr).toBe(0);
    expect(illegalCheck.severity).toBe('critical');

    const fixedLegalCheck = evaluateForeclosureLegality({
      rateType: 'fixed',
      borrowerType: 'individual_non_business',
      sanctionDate: '2026-06-01',
      foreclosurePct: 4,
      disclosedInKfs: true,
      outstandingPrincipal: 450000,
    });
    expect(fixedLegalCheck.violationDetected).toBe(false);
    expect(fixedLegalCheck.allowableFeeInr).toBe(18000);
  });

  it('applies 0% prepayment fee in prepayment simulation for floating individual loans', () => {
    const sim = calculatePrepaymentImpact({
      principal: 500000,
      annualRate: 10.5,
      tenureMonths: 36,
      extraMonthlyPayment: 2000,
      lumpSumPrepayment: 50000,
      lumpSumAtMonth: 6,
      rateType: 'floating',
      borrowerType: 'individual_non_business',
      prepaymentPenaltyPct: 3, // should be ignored/overridden to 0% per RBI rule
    });
    expect(sim.foreclosureOrPrepayFeeApplied).toBe(0);
    expect(sim.interestSaved).toBeGreaterThan(20000);
    expect(sim.monthsSaved).toBeGreaterThan(5);
  });

  it('calculates education moratorium capitalization accurately', () => {
    const edu = calculateEducationMoratorium({
      principal: 2000000,
      annualRatePct: 10,
      courseMonths: 24,
      graceMonths: 12,
      repaymentMonths: 120,
    });
    // 36 months simple interest at 10% on 20L = 6L -> 26L capitalized
    expect(edu.moratoriumMonths).toBe(36);
    expect(edu.simpleInterestAccrued).toBe(600000);
    expect(edu.capitalizedPrincipalWithoutServicing).toBe(2600000);
    expect(edu.totalCostSavedByServicing).toBeGreaterThan(300000);
  });

  it('enforces RBI April 2026 Gold Loan tiered LTV caps (85% / 80% / 75%)', () => {
    const tier1 = calculateGoldLoanLTV({
      goldValueInr: 300000,
      requestedLoanInr: 250000,
      annualRatePct: 9.5,
      tenureMonths: 12,
      isBulletRepayment: true,
    });
    expect(tier1.applicableMaxLtvPct).toBe(85);
    expect(tier1.isWithinRbiCap).toBe(true);

    const tier2 = calculateGoldLoanLTV({
      goldValueInr: 500000,
      requestedLoanInr: 400000,
      annualRatePct: 9.5,
      tenureMonths: 12,
      isBulletRepayment: true,
    });
    expect(tier2.applicableMaxLtvPct).toBe(80);

    const tier3 = calculateGoldLoanLTV({
      goldValueInr: 1000000,
      requestedLoanInr: 800000,
      annualRatePct: 9.85,
      tenureMonths: 12,
      isBulletRepayment: true,
    });
    expect(tier3.applicableMaxLtvPct).toBe(75);
    expect(tier3.isWithinRbiCap).toBe(false);
  });

  it('evaluates refinance break-even and rate-shock stress test cleanly', () => {
    const refi = calculateRefinanceComparison({
      existingPrincipal: 1000000,
      existingRate: 13.0,
      remainingTenureMonths: 48,
      newRate: 10.25,
      newTenureMonths: 48,
      switchingCosts: 8000,
      existingRateType: 'floating',
      foreclosurePctIfFixed: 4, // floating -> 0 foreclosure applied
    });
    expect(refi.foreclosureFeeApplied).toBe(0);
    expect(refi.isViable).toBe(true);
    expect(refi.netLifetimeSavings).toBeGreaterThan(45000);

    const stress = calculateRateShockStressTest(DEMO_PROFILE, 500000, 10.5, 36, [0, 50, 100, 150]);
    expect(stress.length).toBe(4);
    expect(stress[3].stressedEmi).toBeGreaterThan(stress[0].stressedEmi);
  });

  it('computes demo lenders without hardcoded ₹61,000 bug and models Life Happens events', () => {
    const bds = DEMO_LENDERS.map((l) => calculateLoanBreakdown(l.input));
    const apex = bds[0];
    const nova = bds[1];
    expect(nova.totalInterest - apex.totalInterest).toBe(37582); // Verified Section 10 figure
    expect(apex.emi).toBe(16251);
    expect(nova.emi).toBe(12971);

    const fit = calculateLoanlyFitScore(apex, DEMO_PROFILE, bds, DEMO_LENDERS[0].input);
    expect(fit.score).toBeGreaterThan(60);
    expect(fit.rationales.length).toBe(5);

    const life = simulateLifeEvents({
      baseLoan: DEMO_LENDERS[0].input,
      profile: DEMO_PROFILE,
      incomeChangePct: -100, // job loss
      rateShockBps: 50,
      emergencyExpenseInr: 100000,
      extraMonthlyPrepayInr: 0,
      lumpSumPrepayInr: 0,
      keepEmiConstantOnHike: true,
    });
    expect(life.stressedIncome).toBe(0);
    expect(life.monthlyCashAfterShock).toBeLessThan(0);
    expect(life.mitigations.length).toBeGreaterThan(0);

    const affZero = calculateAffordability({ ...DEMO_PROFILE, monthlyIncome: 0 }, 16251);
    expect(affZero.label).toBe('UNSUSTAINABLE');
  });
});
