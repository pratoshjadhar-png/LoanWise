/**
 * TrueCostReceipt — One of three film moments.
 * Film inset with animated scan-beam, count-up bars, plain-language close.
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
  const [animated, setAnimated] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (isInView) {
      setScanning(true);
      const timer = setTimeout(() => { setScanning(false); setAnimated(true); }, 750);
      return () => clearTimeout(timer);
    }
  }, [isInView, breakdown.trueCost]);

  const rows = [
    { label: 'Principal', value: breakdown.principal, pct: 100 },
    { label: 'Interest', value: breakdown.totalInterest, pct: (breakdown.totalInterest / breakdown.principal) * 100 },
    { label: 'Processing Fee', value: breakdown.processingFee, pct: (breakdown.processingFee / breakdown.principal) * 100 },
    { label: 'GST', value: breakdown.gst, pct: (breakdown.gst / breakdown.principal) * 100 },
    ...(breakdown.insurancePremium > 0 ? [{ label: 'Insurance', value: breakdown.insurancePremium, pct: (breakdown.insurancePremium / breakdown.principal) * 100 }] : []),
    ...(breakdown.otherFees > 0 ? [{ label: 'Other Fees', value: breakdown.otherFees, pct: (breakdown.otherFees / breakdown.principal) * 100 }] : []),
  ];

  return (
    <div ref={ref}>
      <p className="label-xs mb-6">TRUE COST</p>

      {/* Film inset — one of three named film moments */}
      <div
        className="film-inset"
        style={{
          padding: '28px 28px 24px',
          maxWidth: 520,
          borderRadius: 'var(--radius-film)',
          boxShadow: '0 4px 32px rgba(21,20,15,0.22)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Scan beam sweeps once on mount */}
        {scanning && <div className="scan-beam" />}

        <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: '0.12em', color: 'rgba(247,244,236,0.4)', marginBottom: 6, textTransform: 'uppercase' }}>
          {lenderName} — ₹{(breakdown.principal / 100000).toFixed(0)}L loan
        </p>

        <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 48, fontWeight: 600, color: '#F7F4EC', marginBottom: 28, lineHeight: 1 }}>
          {animated ? <MonoNumber value={breakdown.trueCost} prefix="₹" duration={800} /> : '—'}
        </div>

        {/* Animated bar chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row, i) => (
            <div key={row.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'rgba(247,244,236,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  {row.label}
                </span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 500, color: 'rgba(247,244,236,0.9)' }}>
                  {animated ? <MonoNumber value={row.value} prefix="₹" duration={600} /> : '—'}
                </span>
              </div>
              <div style={{ height: 3, background: 'rgba(247,244,236,0.08)', position: 'relative', overflow: 'hidden', borderRadius: 0 }}>
                <motion.div
                  style={{ position: 'absolute', inset: '0 auto 0 0', height: '100%', background: i === 0 ? 'rgba(247,244,236,0.5)' : '#C6F135', borderRadius: 0 }}
                  initial={{ width: 0 }}
                  animate={animated ? { width: `${Math.min(row.pct, 100)}%` } : { width: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Stamp */}
        {animated && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            style={{ marginTop: 20 }}
          >
            <span className="stamp" style={{ color: 'rgba(247,244,236,0.4)', borderColor: 'rgba(247,244,236,0.2)' }}>
              ✓ Verified
            </span>
          </motion.div>
        )}
      </div>

      {/* Plain-language close — back to paper */}
      {animated && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          style={{ marginTop: 24, maxWidth: 520 }}
        >
          <div style={{ borderLeft: '2px solid var(--color-signal)', paddingLeft: 16 }}>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 19, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.4 }}>
              You will actually pay ₹{breakdown.costAbovePrincipal.toLocaleString('en-IN')} above the amount you borrowed.
            </p>
          </div>
          {aiExplanation && (
            <p style={{ marginTop: 16, fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.75, maxWidth: 480 }}>
              {aiExplanation}
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}
