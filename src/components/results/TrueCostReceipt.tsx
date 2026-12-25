/**
 * TrueCostReceipt — One of three film moments.
 * Displays True Cost, Net Disbursal, and BOTH Nominal & Effective Annual APR per RBI KFS convention.
 * Zero set-state-in-effect lint warnings.
 */

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { MonoNumber } from '../ui/MonoNumber';
import type { LoanBreakdown } from '../../engine/financialEngine';

interface TrueCostReceiptProps {
  breakdown: LoanBreakdown;
  lenderName: string;
  aiExplanation?: string;
}

export function TrueCostReceipt({ breakdown, lenderName, aiExplanation }: TrueCostReceiptProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });
  const [revealState, setRevealState] = useState<'idle' | 'scanning' | 'done'>('idle');

  useEffect(() => {
    if (!isInView) return;
    const startTimer = setTimeout(() => setRevealState('scanning'), 20);
    const doneTimer = setTimeout(() => setRevealState('done'), 750);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(doneTimer);
    };
  }, [isInView, breakdown.trueCost]);

  const animated = revealState === 'done' || isInView;
  const scanning = revealState === 'scanning';

  const rows = [
    { label: 'Principal', value: breakdown.principal, pct: 100 },
    { label: 'Interest', value: breakdown.totalInterest, pct: (breakdown.totalInterest / (breakdown.principal || 1)) * 100 },
    { label: 'Processing Fee', value: breakdown.processingFee, pct: (breakdown.processingFee / (breakdown.principal || 1)) * 100 },
    { label: 'GST (18%)', value: breakdown.gst, pct: (breakdown.gst / (breakdown.principal || 1)) * 100 },
    ...(breakdown.insurancePremium > 0
      ? [{ label: 'Insurance', value: breakdown.insurancePremium, pct: (breakdown.insurancePremium / (breakdown.principal || 1)) * 100 }]
      : []),
    ...(breakdown.otherFees > 0
      ? [{ label: 'Other Fees', value: breakdown.otherFees, pct: (breakdown.otherFees / (breakdown.principal || 1)) * 100 }]
      : []),
  ];

  return (
    <div ref={ref}>
      <p className="label-xs mb-6">TRUE COST & KFS APR RADIOGRAPH</p>

      <div
        className="film-inset"
        style={{
          padding: '28px 28px 24px',
          maxWidth: 580,
          borderRadius: 'var(--radius-film)',
          boxShadow: '0 4px 32px rgba(21,20,15,0.22)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {scanning && <div className="scan-beam" />}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
          <p className="film-label">
            {lenderName} — ₹{(breakdown.principal / 100000).toFixed(1)}L LOAN
          </p>
          <p className="film-value-signal" style={{ fontSize: 11 }}>
            NET DISBURSED: ₹{breakdown.netDisbursed.toLocaleString('en-IN')}
          </p>
        </div>

        <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 'clamp(36px, 5vw, 48px)', fontWeight: 600, color: '#F7F4EC', marginBottom: 16, lineHeight: 1 }}>
          {animated ? <MonoNumber value={breakdown.trueCost} prefix="₹" duration={700} /> : '—'}
        </div>

        {/* APR Conventions Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            padding: '10px 12px',
            background: 'rgba(247,244,236,0.05)',
            border: '1px solid rgba(247,244,236,0.12)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: 22,
          }}
        >
          <div>
            <p className="film-label">NOMINAL APR (MONTHLY IRR × 12)</p>
            <p className="film-value-signal" style={{ fontSize: 16, marginTop: 2 }}>
              {breakdown.nominalAprPct.toFixed(2)}% p.a.
            </p>
          </div>
          <div>
            <p className="film-label">EFFECTIVE ANNUAL APR</p>
            <p className="film-value" style={{ fontSize: 16, marginTop: 2 }}>
              {breakdown.effectiveAprPct.toFixed(2)}% p.a.
            </p>
          </div>
        </div>

        {/* Animated bar chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((row, i) => (
            <div key={row.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="film-label">{row.label}</span>
                <span className="film-value" style={{ fontSize: 12 }}>
                  <MonoNumber value={row.value} prefix="₹" duration={500} />
                </span>
              </div>
              <div style={{ height: 3, background: 'rgba(247,244,236,0.08)', position: 'relative', overflow: 'hidden' }}>
                <motion.div
                  style={{ position: 'absolute', inset: '0 auto 0 0', height: '100%', background: i === 0 ? 'rgba(247,244,236,0.55)' : '#C6F135' }}
                  initial={{ width: 0 }}
                  animate={animated ? { width: `${Math.min(row.pct, 100)}%` } : { width: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="stamp" style={{ color: 'rgba(247,244,236,0.55)', borderColor: 'rgba(247,244,236,0.22)' }}>
            ✓ IRR Computed Deterministically
          </span>
          <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'rgba(247,244,236,0.5)' }}>
            Match convention against lender KFS
          </span>
        </div>
      </div>

      <div style={{ marginTop: 24, maxWidth: 580 }}>
        <div style={{ borderLeft: '2px solid var(--color-teal)', paddingLeft: 16 }}>
          <p style={{ fontFamily: 'Fraunces, serif', fontSize: 19, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.4 }}>
            You will actually pay ₹{breakdown.costAbovePrincipal.toLocaleString('en-IN')} above the amount you borrowed.
          </p>
        </div>
        {aiExplanation && (
          <p style={{ marginTop: 14, fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.75 }}>
            {aiExplanation}
          </p>
        )}
      </div>
    </div>
  );
}
