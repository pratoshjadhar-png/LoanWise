/**
 * HiddenCostDetector — Section 8: "What your loan doesn't show upfront"
 * A ledger panel (paper, not film) listing flagged charges in --warn.
 * Tapping a flagged line expands an AI-generated, plain-language explanation.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DEMO_HIDDEN_COSTS } from '../../engine/demoData';

interface HiddenCostDetectorProps {
  charges?: typeof DEMO_HIDDEN_COSTS;
  className?: string;
}

export function HiddenCostDetector({ charges = DEMO_HIDDEN_COSTS, className = '' }: HiddenCostDetectorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className={className}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1" style={{ color: 'var(--color-warn)' }}>HIDDEN COST DETECTOR</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            What your loan doesn't show upfront
          </h3>
        </div>
        <span className="stamp stamp-signal">✓ AI Verified</span>
      </div>

      <div style={{
        background: 'var(--color-paper)',
        border: '1px solid var(--color-hairline)',
        borderRadius: 'var(--radius-sm)',
        padding: '8px 20px',
      }}>
        <div style={{ padding: '12px 0 8px', borderBottom: '1px solid var(--color-hairline)' }}>
          <span className="label-xs" style={{ letterSpacing: '0.1em' }}>CHARGES & CLAUSES</span>
        </div>

        {charges.map((cost) => {
          const isExp = expandedId === cost.id;
          return (
            <div key={cost.id} style={{ borderBottom: '1px solid var(--color-hairline)' }}>
              <div
                onClick={() => toggle(cost.id)}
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
                  {/* Crosshair / loupe marker */}
                  <svg width={14} height={14} viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
                    <circle cx={7} cy={7} r={6} stroke="var(--color-warn)" strokeWidth={1.25} />
                    <line x1={1} y1={7} x2={13} y2={7} stroke="var(--color-warn)" strokeWidth={1.25} />
                    <circle cx={7} cy={7} r={1.5} fill="var(--color-warn)" />
                  </svg>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>
                    {cost.label.split('—')[0]?.trim()}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: 'var(--color-warn)' }}>
                    {cost.label.split('—')[1]?.trim() || cost.label}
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

              {/* Expandable plain-language explanation */}
              <AnimatePresence>
                {isExp && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div style={{
                      padding: '12px 16px 16px',
                      marginBottom: 12,
                      background: 'rgba(181,84,31,0.06)',
                      borderLeft: '2px solid var(--color-warn)',
                      borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                    }}>
                      <p style={{ fontSize: 13, color: 'var(--color-ink)', lineHeight: 1.7 }}>
                        {cost.detail}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {/* Clean confirmation line */}
        <div style={{ padding: '14px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: 'var(--color-zone-comfortable)', fontSize: 14 }}>✓</span>
          <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-zone-comfortable)' }}>
            No documentation fee or mandatory bundled insurance detected
          </span>
        </div>
      </div>

      <p style={{ marginTop: 10, fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
        Tap any flagged line to inspect the AI explanation and potential financial impact.
      </p>
    </div>
  );
}
