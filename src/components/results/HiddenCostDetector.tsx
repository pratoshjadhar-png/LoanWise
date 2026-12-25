/**
 * HiddenCostDetector — Section 8 & Section 2.A.3: "What your loan doesn't show upfront"
 * A ledger panel (paper, not film) listing flagged charges in --warn.
 * Tapping a flagged line expands an AI-generated explanation citing the Lender Red-Flag Library & RBI/IRDAI circulars.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LENDER_RED_FLAG_LIBRARY } from '../../engine/financialEngine';
import type { RedFlagItem } from '../../engine/financialEngine';

interface HiddenCostDetectorProps {
  flags?: RedFlagItem[];
  className?: string;
}

export function HiddenCostDetector({ flags = LENDER_RED_FLAG_LIBRARY.slice(0, 4), className = '' }: HiddenCostDetectorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(flags[0]?.id || null);

  const toggle = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className={className}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1" style={{ color: 'var(--color-warn)' }}>HIDDEN COST & CLAUSE DETECTOR</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            What your loan doesn't show upfront
          </h3>
        </div>
        <span className="stamp stamp-signal">✓ Red-Flag Audit</span>
      </div>

      <div
        style={{
          background: 'var(--color-paper)',
          border: '1px solid var(--color-hairline)',
          borderRadius: 'var(--radius-sm)',
          padding: '8px 20px',
        }}
      >
        <div style={{ padding: '12px 0 8px', borderBottom: '1px solid var(--color-hairline)', display: 'flex', justifyContent: 'space-between' }}>
          <span className="label-xs" style={{ letterSpacing: '0.1em' }}>FLAGGED CLAUSES & REGULATORY CHECKS</span>
          <span className="label-xs" style={{ color: 'var(--color-warn)' }}>{flags.length} POTENTIAL COST FACTORS</span>
        </div>

        {flags.map((flag) => {
          const isExp = expandedId === flag.id;
          const isHigh = flag.severity === 'high';

          return (
            <div key={flag.id} style={{ borderBottom: '1px solid var(--color-hairline)' }}>
              <div
                onClick={() => toggle(flag.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 0',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Crosshair marker */}
                  <svg width={14} height={14} viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
                    <circle cx={7} cy={7} r={6} stroke="var(--color-warn)" strokeWidth={1.25} />
                    <line x1={1} y1={7} x2={13} y2={7} stroke="var(--color-warn)" strokeWidth={1.25} />
                    <circle cx={7} cy={7} r={1.5} fill="var(--color-warn)" />
                  </svg>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>
                    {flag.title}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      fontFamily: 'IBM Plex Mono',
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: '0.08em',
                      padding: '2px 6px',
                      borderRadius: 'var(--radius-sm)',
                      background: isHigh ? 'rgba(181,84,31,0.12)' : 'rgba(21,20,15,0.06)',
                      color: isHigh ? 'var(--color-warn)' : 'var(--color-charcoal)',
                    }}
                  >
                    {flag.severity.toUpperCase()} RISK
                  </span>
                  <motion.span
                    animate={{ rotate: isExp ? 180 : 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    style={{ display: 'inline-block', fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}
                  >
                    ▼
                  </motion.span>
                </div>
              </div>

              {/* Expandable plain-language explanation & action script */}
              <AnimatePresence>
                {isExp && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div
                      style={{
                        margin: '0 0 16px 24px',
                        padding: '14px 18px',
                        background: 'var(--color-paper-dim)',
                        borderLeft: '2px solid var(--color-warn)',
                        borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                      }}
                    >
                      <p style={{ fontSize: 13, color: 'var(--color-ink)', lineHeight: 1.6, marginBottom: 8 }}>
                        {flag.plainDescription}
                      </p>

                      {/* Rule citation */}
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', lineHeight: 1.5, marginBottom: 10 }}>
                        <strong style={{ color: 'var(--color-ink)' }}>Rule Citation:</strong> {flag.ruleCitation}
                      </p>

                      {/* Action script */}
                      <div style={{ background: 'rgba(198,241,53,0.1)', border: '1px solid rgba(198,241,53,0.3)', padding: '10px 12px', borderRadius: 'var(--radius-sm)' }}>
                        <p className="label-xs" style={{ color: 'var(--color-signal-ink)', marginBottom: 2 }}>ACTIONABLE NEGOTIATION SCRIPT</p>
                        <p style={{ fontSize: 12, fontStyle: 'italic', color: 'var(--color-ink)', lineHeight: 1.5 }}>
                          "{flag.actionScript}"
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {/* Good news footer */}
        {flags.length === 0 && (
          <div style={{ padding: '14px 0 10px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: '#5C7A52', fontFamily: 'IBM Plex Mono', fontSize: 13 }}>✓</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-charcoal)' }}>
              No documentation duplication or hidden administrative subscription fees detected.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
