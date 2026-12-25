/**
 * LoanlyFitScore — Section 16 & Section 17: LOANLY Fit Score
 * Weighted breakdown shown as a horizontal stacked ledger bar with 5-factor rationales.
 * Disclaimed clearly as an internal prototype score.
 */

import { motion } from 'framer-motion';
import { MonoNumber } from '../ui/MonoNumber';
import type { LoanlyFitScore as LoanlyFitScoreType } from '../../engine/financialEngine';

interface LoanlyFitScoreProps {
  score?: number;
  label?: string;
  lenderName?: string;
  fit?: LoanlyFitScoreType;
}

const WEIGHTS = [
  { key: 'cost', label: 'Total Cost', weight: 35, color: '#C6F135' },
  { key: 'affordability', label: 'Affordability', weight: 30, color: '#5C7A52' },
  { key: 'flexibility', label: 'Flexibility', weight: 15, color: '#8A8070' },
  { key: 'fees', label: 'Fees', weight: 10, color: '#B5541F' },
  { key: 'risk', label: 'Risk & Transparency', weight: 10, color: '#15140F' },
];

export function LoanlyFitScore({
  score = 91,
  label = 'EXCELLENT FIT',
  lenderName = 'Lender',
  fit,
}: LoanlyFitScoreProps) {
  const s = fit ?? ({
    score,
    label,
    trafficLight: 'AMBER' as const,
    breakdown: {
      totalCostScore: 0,
      affordabilityScore: 0,
      flexibilityScore: 0,
      feesScore: 0,
      riskTransparencyScore: 0,
      interestWeight: 0,
      feeWeight: 0,
      tenureWeight: 0,
      affordabilityWeight: 0,
    },
    rationales: [] as string[],
  });
  const trafficLightColor = s.trafficLight === 'GREEN' ? '#5C7A52' : s.trafficLight === 'AMBER' ? '#B5541F' : 'var(--color-warn)';

  return (
    <div style={{
      background: 'var(--color-paper)',
      border: '1px solid var(--color-hairline)',
      borderRadius: 'var(--radius-sm)',
      padding: '24px 28px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">LOANLY FIT SCORE</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 'clamp(36px, 5vw, 54px)', fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
              <MonoNumber value={s.score} duration={850} />
            </span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, color: 'var(--color-charcoal)' }}> / 100</span>
            <span style={{
              fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em',
              color: 'var(--color-signal-ink)', background: trafficLightColor,
              padding: '3px 8px', borderRadius: 'var(--radius-sm)',
            }}>
              {s.label}
            </span>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', textTransform: 'uppercase' }}>{lenderName}</p>
          <p style={{ fontFamily: 'Fraunces, serif', fontSize: 13, color: 'var(--color-charcoal)', marginTop: 2 }}>Top ranked among analyzed offers</p>
        </div>
      </div>

      {/* Horizontal stacked ledger bar */}
      <div style={{ marginBottom: 16 }}>
        <div style={{
          height: 12,
          display: 'flex',
          overflow: 'hidden',
          background: 'var(--color-paper-dim)',
          border: '1px solid var(--color-hairline)',
          borderRadius: 'var(--radius-sm)',
        }}>
          {WEIGHTS.map((item, i) => (
            <motion.div
              key={item.key}
              style={{
                width: `${item.weight}%`,
                background: item.color,
                borderRight: i < WEIGHTS.length - 1 ? '1px solid var(--color-paper)' : 'none',
              }}
              initial={{ scaleX: 0, originX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.2 + i * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </div>
      </div>

      {/* 5-factor breakdown ledger */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, paddingTop: 8 }}>
        {WEIGHTS.map((item) => (
          <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: 1, background: item.color, flexShrink: 0 }} />
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
              {item.label} <strong style={{ color: 'var(--color-ink)', fontWeight: 600 }}>({item.weight}%)</strong>
            </span>
          </div>
        ))}
      </div>

      {/* Rationales */}
      {s.rationales.length > 0 && (
        <div style={{ marginTop: 20, paddingTop: 12, borderTop: '1px solid var(--color-hairline)' }}>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 10 }}>WHY THIS SCORE</p>
          {s.rationales.map((r, i) => (
            <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono', fontSize: 11.5, color: 'var(--color-ink)', lineHeight: 1.5 }}>
              {r}
            </div>
          ))}
        </div>
      )}

      <p style={{ marginTop: 20, paddingTop: 12, borderTop: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', letterSpacing: '0.04em' }}>
        An internal LoanWise prototype score — not an official credit score.
      </p>
    </div>
  );
}

export default LoanlyFitScore;