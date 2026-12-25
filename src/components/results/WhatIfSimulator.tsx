/**
 * WhatIfSimulator — Instrument-style sliders backed by deterministic financialEngine.
 * Supports Tenure, Interest Rate, Monthly Income, Extra Monthly Prepayment, AND One-Time Lump-Sum Prepayment
 * with RBI 2025 floating-rate 0% foreclosure penalty enforcement.
 * Fixes set-state-in-effect lint warning by tracking lender key without effect sync.
 */

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MonoNumber } from '../ui/MonoNumber';
import {
  calculateAffordability,
  calculateLoanBreakdown,
  calculatePrepaymentImpact,
  formatINR,
  type LoanInput,
  type UserProfile,
} from '../../engine/financialEngine';
import { aiService } from '../../ai/aiLayer';

interface WhatIfSimulatorProps {
  baseInput: LoanInput;
  profile: UserProfile;
}

interface InstrumentSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}

function InstrumentSlider({ id, label, value, min, max, step, format, onChange }: InstrumentSliderProps) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <label htmlFor={id} className="label-xs">
          {label}
        </label>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 17, fontWeight: 600, color: 'var(--color-ink)' }}>
          {format(value)}
        </span>
      </div>

      <div style={{ position: 'relative' }}>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ width: '100%' }}
        />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            width: `${pct}%`,
            height: 2,
            background: 'var(--color-teal)',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>{format(min)}</span>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>{format(max)}</span>
      </div>
    </div>
  );
}

function computePayoffDate(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function WhatIfSimulator({ baseInput, profile }: WhatIfSimulatorProps) {
  const [prevBaseKey, setPrevBaseKey] = useState(`${baseInput.annualRate}-${baseInput.tenureMonths}-${profile.monthlyIncome}`);
  const [rate, setRate] = useState(baseInput.annualRate);
  const [tenure, setTenure] = useState(baseInput.tenureMonths);
  const [income, setIncome] = useState(profile.monthlyIncome || 55000);
  const [extra, setExtra] = useState(0);
  const [lumpSum, setLumpSum] = useState(0);
  const [aiSentence, setAiSentence] = useState('');
  const [sweeping, setSweeping] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // React-recommended render-time sync when props change (avoids cascading useEffect setState warning)
  const currentKey = `${baseInput.annualRate}-${baseInput.tenureMonths}-${profile.monthlyIncome}`;
  if (currentKey !== prevBaseKey) {
    setPrevBaseKey(currentKey);
    setRate(baseInput.annualRate);
    setTenure(baseInput.tenureMonths);
    setIncome(profile.monthlyIncome || 55000);
  }

  const baseBreakdown = calculateLoanBreakdown(baseInput);
  const simInput: LoanInput = { ...baseInput, annualRate: rate, tenureMonths: tenure };
  const breakdown = calculateLoanBreakdown(simInput);

  const prepaySim = calculatePrepaymentImpact({
    principal: baseInput.principal,
    annualRate: rate,
    tenureMonths: tenure,
    extraMonthlyPayment: extra,
    lumpSumPrepayment: lumpSum,
    lumpSumAtMonth: 6,
    rateType: baseInput.rateType ?? 'floating',
    borrowerType: baseInput.borrowerType ?? 'individual_non_business',
    prepaymentPenaltyPct: baseInput.prepaymentPenaltyPct ?? 0,
    disclosedInKfs: baseInput.disclosedInKfs ?? true,
  });

  const effectiveEMI = breakdown.emi + extra;
  const payoffMonths = prepaySim.newMonths;
  const totalInterest = prepaySim.newTotalInterest;
  const simulatedProfile: UserProfile = { ...profile, monthlyIncome: income };
  const affordability = calculateAffordability(simulatedProfile, effectiveEMI);
  const totalFees = breakdown.processingFee + breakdown.gst + (breakdown.insurancePremium || 0) + prepaySim.foreclosureOrPrepayFeeApplied;
  const totalRepayment = baseInput.principal + totalInterest + totalFees;
  const interestSaved = baseBreakdown.totalInterest - totalInterest;
  const monthsSaved = baseInput.tenureMonths - payoffMonths;
  const payoffDate = computePayoffDate(payoffMonths);

  const handleChange = (setter: (v: number) => void) => (v: number) => {
    setter(v);
    setSweeping(true);
    setTimeout(() => setSweeping(false), 450);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const sentence = await aiService.explainSimulatorDelta(
        {
          emi: baseBreakdown.emi,
          totalInterest: baseBreakdown.totalInterest,
          payoffMonths: baseInput.tenureMonths,
          trueCost: baseBreakdown.trueCost,
        },
        {
          emi: effectiveEMI,
          totalInterest,
          payoffMonths,
          trueCost: totalRepayment,
        }
      );
      setAiSentence(sentence);
    }, 350);
  };

  const ZONE_COLORS: Record<string, string> = {
    COMFORTABLE: '#3F6A38',
    MANAGEABLE: '#6D6659',
    RISKY: '#A64B17',
    UNSUSTAINABLE: '#8C1D18',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">WHAT-IF SIMULATOR</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Change one variable — watch true cost move.
          </h3>
        </div>
        <span className="stamp">
          {baseInput.rateType === 'fixed' ? 'FIXED RATE RULES' : 'FLOATING: 0% PREPAY FEE'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-9 items-start">
        <div>
          <InstrumentSlider
            id="sim-tenure"
            label="LOAN TENURE"
            value={tenure}
            min={6}
            max={240}
            step={6}
            format={(v) => `${v} mo (${(v / 12).toFixed(1)} yrs)`}
            onChange={handleChange(setTenure)}
          />
          <InstrumentSlider
            id="sim-rate"
            label="INTEREST RATE"
            value={rate}
            min={6}
            max={24}
            step={0.1}
            format={(v) => `${v.toFixed(1)}% p.a.`}
            onChange={handleChange(setRate)}
          />
          <InstrumentSlider
            id="sim-income"
            label="MONTHLY INCOME"
            value={income}
            min={25000}
            max={350000}
            step={5000}
            format={(v) => formatINR(v)}
            onChange={handleChange(setIncome)}
          />
          <InstrumentSlider
            id="sim-extra"
            label="EXTRA MONTHLY PREPAYMENT"
            value={extra}
            min={0}
            max={35000}
            step={500}
            format={(v) => (v === 0 ? '₹0 / mo' : `+${formatINR(v)} / mo`)}
            onChange={handleChange(setExtra)}
          />
          <InstrumentSlider
            id="sim-lump"
            label="ONE-TIME LUMP SUM AT MONTH 6"
            value={lumpSum}
            min={0}
            max={Math.min(500000, baseInput.principal)}
            step={10000}
            format={(v) => (v === 0 ? '₹0' : formatINR(v))}
            onChange={handleChange(setLumpSum)}
          />
        </div>

        <div style={{ position: 'relative', overflow: 'hidden' }}>
          {sweeping && <div className="scan-beam-v" style={{ height: 2 }} />}

          {[
            { label: '01 — Monthly Outflow (EMI + Extra)', value: effectiveEMI, formatINR: true },
            { label: '02 — Total Interest', value: totalInterest, formatINR: true },
            { label: '03 — Total Repayment + Fees', value: totalRepayment, formatINR: true },
            { label: '04 — Remaining Monthly Cash', value: affordability.remainingCash, formatINR: true },
            { label: '05 — Payoff Timeline', value: payoffMonths, suffix: ` mo (${payoffDate})` },
          ].map((item) => (
            <div key={item.label} className={`ledger-row ${sweeping ? 'row-sweep' : ''}`}>
              <span className="label-xs">{item.label}</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>
                <MonoNumber value={item.value} formatINR={Boolean(item.formatINR)} suffix={item.suffix || ''} duration={300} />
              </span>
            </div>
          ))}

          <div className={`ledger-row ${sweeping ? 'row-sweep' : ''}`}>
            <span className="label-xs">06 — Affordability Score</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>
                <MonoNumber value={affordability.score} duration={300} />/100
              </span>
              <span
                style={{
                  fontFamily: 'IBM Plex Mono',
                  fontSize: 10,
                  fontWeight: 600,
                  color: '#FFFFFF',
                  background: ZONE_COLORS[affordability.label] || '#3F6A38',
                  padding: '2px 7px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {affordability.label}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 10, fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
            Prepayment Penalty Applied: <strong>{formatINR(prepaySim.foreclosureOrPrepayFeeApplied)}</strong>{' '}
            {baseInput.rateType === 'floating' && '(RBI 2025 Directions: 0% for floating individual loans)'}
          </div>

          {(interestSaved > 500 || monthsSaved > 0) && (
            <div style={{ marginTop: 14, padding: '12px 14px', borderLeft: '2px solid var(--color-positive)', background: 'rgba(63,106,56,0.08)' }}>
              {interestSaved > 0 && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-positive)' }}>
                  ✓ Interest saved vs baseline: {formatINR(interestSaved)}
                </p>
              )}
              {monthsSaved > 0 && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-positive)', marginTop: 2 }}>
                  ✓ Debt-free {monthsSaved} month{monthsSaved !== 1 ? 's' : ''} earlier ({payoffDate})
                </p>
              )}
            </div>
          )}

          <AnimatePresence mode="wait">
            {aiSentence && (
              <motion.p
                key={aiSentence}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  marginTop: 14,
                  fontSize: 14,
                  color: 'var(--color-charcoal)',
                  lineHeight: 1.7,
                  fontStyle: 'italic',
                  fontFamily: 'Fraunces, serif',
                  borderLeft: '2px solid var(--color-teal)',
                  paddingLeft: 12,
                }}
              >
                "{aiSentence}"
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
