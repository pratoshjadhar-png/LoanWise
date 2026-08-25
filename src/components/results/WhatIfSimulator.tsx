/**
 * WhatIfSimulator — Paper surface, instrument-style sliders.
 * 4 Sliders: Tenure, Rate, Monthly Income, Extra Prepayment.
 * 6 Live Outputs: EMI, Total Interest, Total Repayment, Remaining Monthly Cash, Affordability Score, Payoff Date.
 * Scan-beam sweep on row update. Grounded AI explanation after each change.
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MonoNumber } from '../ui/MonoNumber';
import { calculateLoanBreakdown, calculateAffordability } from '../../engine/financialEngine';
import { aiService } from '../../ai/aiLayer';
import type { LoanInput, UserProfile } from '../../engine/financialEngine';

interface WhatIfSimulatorProps {
  baseInput: LoanInput;
  profile: UserProfile;
}

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

interface InstrumentSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}

function InstrumentSlider({ label, value, min, max, step, format, onChange }: InstrumentSliderProps) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <span className="label-xs">{label}</span>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>
          {format(value)}
        </span>
      </div>

      {/* Custom slider track */}
      <div style={{ position: 'relative' }}>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ width: '100%', cursor: 'pointer' }}
          className="focus:outline-none focus:ring-1 focus:ring-signal"
        />
        {/* Signal fill overlay */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            width: `${pct}%`,
            height: 2,
            background: 'var(--color-signal)',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            transition: 'width 60ms linear',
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
  const [rate, setRate] = useState(baseInput.annualRate);
  const [tenure, setTenure] = useState(baseInput.tenureMonths);
  const [income, setIncome] = useState(profile.monthlyIncome || 55000);
  const [extra, setExtra] = useState(0);
  const [aiSentence, setAiSentence] = useState('');
  const [sweeping, setSweeping] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Sync state when active lender changes
  useEffect(() => {
    setRate(baseInput.annualRate);
    setTenure(baseInput.tenureMonths);
    setIncome(profile.monthlyIncome || 55000);
  }, [baseInput.annualRate, baseInput.tenureMonths, profile.monthlyIncome]);

  const baseBreakdown = calculateLoanBreakdown(baseInput);
  const simInput: LoanInput = { ...baseInput, annualRate: rate, tenureMonths: tenure };
  const breakdown = calculateLoanBreakdown(simInput);
  const effectiveEMI = breakdown.emi + extra;

  // Extra-payment payoff simulation
  const r = rate / 12 / 100;
  let payoffMonths = tenure;
  let totalInterest = breakdown.totalInterest;

  if (extra > 0 && r > 0) {
    let bal = baseInput.principal;
    let m = 0;
    let ti = 0;
    while (bal > 0 && m < 360) {
      const ip = bal * r;
      ti += ip;
      const pp = Math.min(effectiveEMI - ip, bal);
      bal -= pp;
      m++;
    }
    payoffMonths = Math.max(1, m);
    totalInterest = Math.round(ti);
  }

  const simulatedProfile: UserProfile = { ...profile, monthlyIncome: income };
  const affordability = calculateAffordability(simulatedProfile, effectiveEMI);
  const totalRepayment = baseInput.principal + totalInterest + (breakdown.processingFee + breakdown.gst + (breakdown.insurancePremium || 0));
  const interestSaved = breakdown.totalInterest - totalInterest;
  const monthsSaved = tenure - payoffMonths;
  const payoffDate = computePayoffDate(payoffMonths);

  const handleChange = (setter: (v: number) => void) => (v: number) => {
    setter(v);
    setSweeping(true);
    setTimeout(() => setSweeping(false), 450);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const before = {
        emi: baseBreakdown.emi,
        totalInterest: baseBreakdown.totalInterest,
        payoffMonths: baseInput.tenureMonths,
        trueCost: baseBreakdown.trueCost,
      };
      const after = {
        emi: effectiveEMI,
        totalInterest,
        payoffMonths,
        trueCost: totalRepayment,
      };
      const sentence = await aiService.explainSimulatorDelta(before, after);
      setAiSentence(sentence);
    }, 600);
  };

  const ZONE_COLORS: Record<string, string> = {
    COMFORTABLE: '#5C7A52',
    MANAGEABLE: '#8A8070',
    RISKY: '#B5541F',
    UNSUSTAINABLE: '#7A2E22',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">WHAT-IF SIMULATOR</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Change one thing.
          </h3>
        </div>
        <span className="stamp" style={{ fontSize: 9 }}>
          REAL-TIME ENGINE
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '36px', alignItems: 'start' }}>
        {/* Sliders (4 parameters per Section 13) */}
        <div>
          <InstrumentSlider
            label="LOAN TENURE"
            value={tenure}
            min={6}
            max={120}
            step={6}
            format={(v) => `${v} months (${(v / 12).toFixed(1)} yrs)`}
            onChange={handleChange(setTenure)}
          />
          <InstrumentSlider
            label="INTEREST RATE"
            value={rate}
            min={6}
            max={22}
            step={0.1}
            format={(v) => `${v.toFixed(1)}% p.a.`}
            onChange={handleChange(setRate)}
          />
          <InstrumentSlider
            label="MONTHLY INCOME"
            value={income}
            min={25000}
            max={300000}
            step={5000}
            format={(v) => INR(v)}
            onChange={handleChange(setIncome)}
          />
          <InstrumentSlider
            label="EXTRA MONTHLY PREPAYMENT"
            value={extra}
            min={0}
            max={30000}
            step={500}
            format={(v) => (v === 0 ? '₹0 / month' : `+${INR(v)} / mo`)}
            onChange={handleChange(setExtra)}
          />
        </div>

        {/* Live outputs (All 6 outputs per Section 13) */}
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          {/* Sweep beam across outputs on change */}
          {sweeping && (
            <div className="scan-beam-v" style={{ background: 'rgba(198,241,53,0.2)', boxShadow: 'none', height: 2 }} />
          )}

          {[
            { label: '01 — Monthly EMI', value: effectiveEMI, formatINR: true },
            { label: '02 — Total Interest', value: totalInterest, formatINR: true },
            { label: '03 — Total Repayment', value: totalRepayment, formatINR: true },
            { label: '04 — Remaining Monthly Cash', value: Math.max(0, affordability.remainingCash), formatINR: true },
            { label: '05 — Payoff Timeline', value: payoffMonths, suffix: ` mo (${payoffDate})` },
          ].map((item) => (
            <div
              key={item.label}
              className={sweeping ? 'row-sweep' : ''}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                padding: '11px 0',
                borderBottom: '1px solid var(--color-hairline)',
              }}
            >
              <span className="label-xs">{item.label}</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>
                <MonoNumber
                  value={item.value}
                  formatINR={Boolean(item.formatINR)}
                  suffix={item.suffix || ''}
                  duration={350}
                />
              </span>
            </div>
          ))}

          {/* 06 — Affordability Score output */}
          <div
            className={sweeping ? 'row-sweep' : ''}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 0',
              borderBottom: '1px solid var(--color-hairline)',
            }}
          >
            <span className="label-xs">06 — Affordability Score</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)' }}>
                <MonoNumber value={affordability.score} duration={350} />/100
              </span>
              <span
                style={{
                  fontFamily: 'IBM Plex Mono',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: '#FFFFFF',
                  background: ZONE_COLORS[affordability.label] || '#5C7A52',
                  padding: '2px 6px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {affordability.label}
              </span>
            </div>
          </div>

          {/* Savings callout */}
          {(interestSaved > 500 || monthsSaved > 0) && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                marginTop: 14,
                padding: '12px 14px',
                borderLeft: '2px solid #5C7A52',
                background: 'rgba(92,122,82,0.06)',
              }}
            >
              {interestSaved > 0 && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#5C7A52' }}>
                  ✓ Interest saved: {INR(interestSaved)}
                </p>
              )}
              {monthsSaved > 0 && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#5C7A52', marginTop: 2 }}>
                  ✓ Debt-free {monthsSaved} month{monthsSaved !== 1 ? 's' : ''} sooner ({payoffDate})
                </p>
              )}
            </motion.div>
          )}

          {/* AI Grounded One-Liner */}
          <AnimatePresence mode="wait">
            {aiSentence && (
              <motion.p
                key={aiSentence}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                style={{
                  marginTop: 16,
                  fontSize: 14,
                  color: 'var(--color-charcoal)',
                  lineHeight: 1.7,
                  fontStyle: 'italic',
                  fontFamily: 'Fraunces, serif',
                  borderLeft: '2px solid var(--color-signal)',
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
