/**
 * LoanAnatomy — Branching ledger-tree. Paper surface. Thin rules, mono figures.
 * Click any node → one-line explanation inline.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LoanBreakdown } from '../../engine/financialEngine';

interface LoanAnatomyProps { breakdown: LoanBreakdown; }

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

interface TreeNode {
  id: string;
  label: string;
  value: number;
  explanation: string;
  x: number; y: number;
  children?: string[];
}

export function LoanAnatomy({ breakdown }: LoanAnatomyProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const nodes: TreeNode[] = [
    {
      id: 'root', label: 'YOUR LOAN', value: breakdown.trueCost,
      explanation: `Total commitment: ${INR(breakdown.trueCost)}. This is what you will ultimately spend to receive ${INR(breakdown.principal)} today.`,
      x: 300, y: 36, children: ['principal', 'credit-cost'],
    },
    {
      id: 'principal', label: 'PRINCIPAL', value: breakdown.principal,
      explanation: `The ${INR(breakdown.principal)} you actually receive. The only part that returns tangible value — everything else is the price of access.`,
      x: 110, y: 130,
    },
    {
      id: 'credit-cost', label: 'COST OF CREDIT', value: breakdown.costAbovePrincipal,
      explanation: `${INR(breakdown.costAbovePrincipal)} paid above principal — this is the only number worth comparing between lenders.`,
      x: 490, y: 130, children: ['interest', 'fees', ...(breakdown.insurancePremium + breakdown.otherFees > 0 ? ['other'] : [])],
    },
    {
      id: 'interest', label: 'INTEREST', value: breakdown.totalInterest,
      explanation: `Calculated via EMI formula. Largest cost component (${breakdown.costAbovePrincipal > 0 ? ((breakdown.totalInterest / breakdown.costAbovePrincipal) * 100).toFixed(0) : '100'}% of total credit cost).`,
      x: 340, y: 244,
    },
    {
      id: 'fees', label: 'FEES', value: breakdown.processingFee + breakdown.gst,
      explanation: `Processing fee (${INR(breakdown.processingFee)}) + GST (${INR(breakdown.gst)}) charged upfront — independent of tenure.`,
      x: 490, y: 244,
    },
    ...(breakdown.insurancePremium + breakdown.otherFees > 0 ? [{
      id: 'other', label: 'INSURANCE & OTHER', value: breakdown.insurancePremium + breakdown.otherFees,
      explanation: `${INR(breakdown.insurancePremium + breakdown.otherFees)} in bundled or miscellaneous charges. Confirm whether these are truly optional.`,
      x: 640, y: 244,
    }] : []),
  ];

  const map = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges: Array<[string, string]> = [];
  nodes.forEach((n) => n.children?.forEach((c) => edges.push([n.id, c])));

  const toggle = (id: string) => setExpanded((p) => p === id ? null : id);

  return (
    <div>
      <p className="label-xs mb-6">LOAN ANATOMY</p>

      <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px', overflowX: 'auto' }}>
        <svg width="100%" height={290} viewBox="0 0 720 290" style={{ overflow: 'visible', display: 'block', minWidth: 560 }}>
          {/* Connecting rules — thin hairlines */}
          {edges.map(([from, to]) => {
            const a = map[from], b = map[to];
            if (!a || !b) return null;
            return (
              <line key={`${from}-${to}`}
                x1={a.x} y1={a.y + 18} x2={b.x} y2={b.y - 4}
                stroke={expanded === from || expanded === to ? 'var(--color-ink)' : 'var(--color-hairline)'}
                strokeWidth={expanded === from || expanded === to ? 1 : 0.8}
                style={{ transition: 'stroke 0.2s ease' }}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isExp = expanded === node.id;
            return (
              <g key={node.id} style={{ cursor: 'pointer' }} onClick={() => toggle(node.id)}>
                <rect
                  x={node.x - 72} y={node.y - 16} width={144} height={32}
                  fill={isExp ? 'var(--color-ink)' : 'var(--color-paper)'}
                  stroke="var(--color-hairline)"
                  strokeWidth={isExp ? 0 : 1}
                  style={{ transition: 'all 0.2s ease' }}
                />
                <text x={node.x} y={node.y - 3} textAnchor="middle"
                  style={{ fontFamily: 'IBM Plex Mono', fontSize: 8.5, letterSpacing: '0.08em', textTransform: 'uppercase',
                    fill: isExp ? 'rgba(247,244,236,0.5)' : 'var(--color-charcoal)', transition: 'fill 0.2s ease' }}>
                  {node.label}
                </text>
                <text x={node.x} y={node.y + 11} textAnchor="middle"
                  style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600,
                    fill: isExp ? 'var(--color-paper)' : 'var(--color-ink)', transition: 'fill 0.2s ease' }}>
                  {INR(node.value)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Inline explanation */}
        <AnimatePresence>
          {expanded && map[expanded] && (
            <motion.div
              key={expanded}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 14, marginTop: 4, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                {/* Loupe/crosshair glyph */}
                <svg width={14} height={14} viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 2 }}>
                  <circle cx="7" cy="7" r="6" stroke="var(--color-charcoal)" strokeWidth="1.25" />
                  <line x1="1" y1="7" x2="13" y2="7" stroke="var(--color-charcoal)" strokeWidth="1.25" />
                  <circle cx="7" cy="7" r="1.5" fill="var(--color-signal)" />
                </svg>
                <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.65 }}>
                  {map[expanded].explanation}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!expanded && (
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginTop: 8, letterSpacing: '0.06em' }}>
            CLICK ANY NODE TO EXPAND
          </p>
        )}
      </div>
    </div>
  );
}


