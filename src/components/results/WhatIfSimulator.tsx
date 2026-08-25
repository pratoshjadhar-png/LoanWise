/**
 * WhatIfSimulator — Paper surface, instrument-style sliders.
 * Scan-beam sweep on row update. One-line AI explanation after each change.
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
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
        <span className="label-xs">{label}</span>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 600, color: 'var(--color-ink)' }}>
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
          style={{ width: '100%' }}
        />
        {/* Signal fill overlay */}
        <div style={{
          position: 'absolute', top: '50%', left: 0,
          width: `${pct}%`, height: 1,
          background: 'var(--color-signal)',
          transform: 'translateY(-50%)',
          pointerEvents: 'none',
          transition: 'width 60ms linear',
        }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>{format(min)}</span>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>{format(max)}</span>
      </div>
    </div>
  );
}

export function WhatIfSimulator({ baseInput, profile }: WhatIfSimulatorProps) {
  const [rate, setRate]   = useState(baseInput.annualRate);
  const [tenure, setTenure] = useState(baseInput.tenureMonths);
  const [extra, setExtra]   = useState(0);
  const [aiSentence, setAiSentence] = useState('');
  const [sweeping, setSweeping] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Sync state when active lender changes
  useEffect(() => {
    setRate(baseInput.annualRate);
    setTenure(baseInput.tenureMonths);
  }, [baseInput.annualRate, baseInput.tenureMonths]);
  const baseBreakdown = calculateLoanBreakdown(baseInput);

  const simInput: LoanInput = { ...baseInput, annualRate: rate, tenureMonths: tenure };
  const breakdown = calculateLoanBreakdown(simInput);
  const effectiveEMI = breakdown.emi + extra;

  // Extra-payment payoff
  const r = rate / 12 / 100;
  let payoffMonths = tenure, totalInterest = breakdown.totalInterest;
  if (extra > 0) {
    let bal = baseInput.principal, m = 0, ti = 0;
    while (bal > 0 && m < 360) {
      const ip = bal * r; ti += ip;
      const pp = Math.min(effectiveEMI - ip, bal);
      bal -= pp; m++;
    }
    payoffMonths = m;
    totalInterest = Math.round(ti);
  }

  const affordability = calculateAffordability(profile, effectiveEMI);
  const interestSaved = breakdown.totalInterest - totalInterest;
  const monthsSaved   = tenure - payoffMonths;

  const handleChange = (setter: (v: number) => void) => (v: number) => {
    setter(v);
    setSweeping(true);
    setTimeout(() => setSweeping(false), 420);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const before = { emi: baseBreakdown.emi, totalInterest: baseBreakdown.totalInterest, payoffMonths: baseInput.tenureMonths, trueCost: baseBreakdown.trueCost };
      const after  = { emi: effectiveEMI, totalInterest, payoffMonths, trueCost: breakdown.trueCost };
      const sentence = await aiService.explainSimulatorDelta(before, after);
      setAiSentence(sentence);
    }, 700);
  };

  const ZONE_COLORS: Record<string, string> = { COMFORTABLE: '#5C7A52', MANAGEABLE: '#8A8070', RISKY: '#B5541F', UNSUSTAINABLE: '#7A2E22' };

  return (
    <div>
      <p className="label-xs mb-6">WHAT-IF SIMULATOR</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '36px', alignItems: 'start' }}>
        {/* Sliders */}
        <div>
          <InstrumentSlider label="INTEREST RATE"           value={rate}   min={6}    max={22}   step={0.1} format={(v) => `${v.toFixed(1)}%`} onChange={handleChange(setRate)} />
          <InstrumentSlider label="LOAN TENURE"             value={tenure} min={6}    max={120}  step={6}   format={(v) => `${v} months`}       onChange={handleChange(setTenure)} />
          <InstrumentSlider label="EXTRA MONTHLY PAYMENT"   value={extra}  min={0}    max={20000} step={500} format={(v) => v === 0 ? '₹0' : INR(v)} onChange={handleChange(setExtra)} />
        </div>

        {/* Live outputs */}
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          {/* Sweep beam across outputs on change */}
          {sweeping && <div className="scan-beam-v" style={{ background: 'rgba(198,241,53,0.15)', boxShadow: 'none', height: 1 }} />}

          {[
            { label: 'Monthly EMI', value: effectiveEMI },
            { label: 'Total Interest', value: totalInterest },
            { label: 'True Cost', value: breakdown.trueCost + extra * payoffMonths },
            { label: 'Payoff (months)', value: payoffMonths, suffix: ' mo' },
          ].map((item) => (
            <div
              key={item.label}
              className={sweeping ? 'row-sweep' : ''}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 0', borderBottom: '1px solid var(--color-hairline)' }}
            >
              <span className="label-xs">{item.label}</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 19, fontWeight: 600, color: 'var(--color-ink)' }}>
                <MonoNumber value={item.value} formatINR={!item.suffix} suffix={item.suffix || ''} duration={350} />
              </span>
            </div>
          ))}

          {/* Savings callout */}
          {(interestSaved > 500 || monthsSaved > 0) && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ marginTop: 14, padding: '12px 14px', borderLeft: '2px solid #5C7A52', background: 'rgba(92,122,82,0.06)' }}
            >
              {interestSaved > 0 && <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#5C7A52' }}>
                Interest saved: {INR(interestSaved)}
              </p>}
              {monthsSaved > 0 && <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#5C7A52', marginTop: 2 }}>
                Months saved: {monthsSaved}
              </p>}
            </motion.div>
          )}

          {/* Affordability */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, padding: '10px 0', borderTop: '1px solid var(--color-hairline)' }}>
            <span className="label-xs">Affordability</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: ZONE_COLORS[affordability.label] || 'var(--color-ink)' }}>
              {affordability.label}
            </span>
          </div>

          {/* AI one-liner */}
          <AnimatePresence mode="wait">
            {aiSentence && (
              <motion.p
                key={aiSentence}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                style={{ marginTop: 16, fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.7, fontStyle: 'italic', fontFamily: 'Fraunces, serif' }}
              >
                {aiSentence}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
