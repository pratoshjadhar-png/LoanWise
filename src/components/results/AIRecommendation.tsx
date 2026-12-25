/**
 * AIRecommendation — Deterministic verdict + grounded rationale.
 * Zero set-state-in-effect lint warnings (uses async subscription inside effect without sync setState).
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { aiService, type RecommendationResult } from '../../ai/aiLayer';
import type { LoanEntry } from '../../store/storeTypes';
import type { UserProfile } from '../../engine/financialEngine';

interface AIRecommendationProps {
  loans: LoanEntry[];
  profile: UserProfile;
}

export function AIRecommendation({ loans, profile }: AIRecommendationProps) {
  const [result, setResult] = useState<RecommendationResult | null>(null);

  useEffect(() => {
    let active = true;
    const args = loans
      .filter((l) => l.breakdown)
      .map((l) => ({
        id: l.id,
        name: l.name,
        breakdown: l.breakdown!,
      }));

    aiService.generateRecommendation(args, profile).then((r) => {
      if (active) setResult(r);
    });
    return () => {
      active = false;
    };
  }, [loans, profile]);

  if (!result) {
    return (
      <div>
        <p className="label-xs mb-6">COST-INTELLIGENCE VERDICT</p>
        <p className="label-xs" style={{ color: 'var(--color-charcoal)' }}>
          Evaluating deterministic loan metrics...
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="label-xs mb-6">COST-INTELLIGENCE VERDICT</p>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} style={{ marginBottom: 20 }}>
        <h2
          style={{
            fontFamily: 'Fraunces, serif',
            fontSize: 'clamp(26px, 4vw, 40px)',
            fontWeight: 600,
            lineHeight: 1.15,
            color: 'var(--color-ink)',
            letterSpacing: '-0.01em',
          }}
        >
          "{result.verdict}"
        </h2>
      </motion.div>

      <p style={{ fontSize: 15, color: 'var(--color-charcoal)', lineHeight: 1.8, maxWidth: 620, marginBottom: 32 }}>
        {result.rationale}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div style={{ borderTop: '2px solid var(--color-positive)', paddingTop: 16 }}>
          <p className="label-xs mb-4" style={{ color: 'var(--color-positive)' }}>
            KEY ADVANTAGES
          </p>
          {result.whyChoose.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ color: 'var(--color-positive)', fontSize: 14, flexShrink: 0 }}>✓</span>
              <p style={{ fontSize: 14, color: 'var(--color-ink)', lineHeight: 1.6 }}>{item}</p>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '2px solid var(--color-warn)', paddingTop: 16 }}>
          <p className="label-xs mb-4" style={{ color: 'var(--color-warn)' }}>
            REGULATORY & COST CHECKS
          </p>
          {result.watchOut.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ color: 'var(--color-warn)', fontFamily: 'IBM Plex Mono', fontSize: 13, flexShrink: 0 }}>⌖</span>
              <p style={{ fontSize: 14, color: 'var(--color-ink)', lineHeight: 1.6 }}>{item}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="label-xs mt-8" style={{ color: 'var(--color-charcoal)' }}>
        PROTOTYPE DECISION SUPPORT — NOT REGULATED FINANCIAL ADVICE. VERIFY CONTRACT TERMS IN LENDER KFS.
      </p>
    </div>
  );
}
