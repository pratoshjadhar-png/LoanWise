/**
 * AIRecommendation — Fraunces pull-quote verdict. Paper surface, not film.
 * Why ✓ / Watch-out ⌖ two-column layout.
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { aiService } from '../../ai/aiLayer';
import type { LoanEntry } from '../../store/appStore';
import type { UserProfile } from '../../engine/financialEngine';
import type { RecommendationResult } from '../../ai/aiLayer';

interface AIRecommendationProps {
  loans: LoanEntry[];
  profile: UserProfile;
}

export function AIRecommendation({ loans, profile }: AIRecommendationProps) {
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const args = loans.filter((l) => l.breakdown).map((l) => ({
      id: l.id, name: l.name, breakdown: l.breakdown!,
    }));
    aiService.generateRecommendation(args, profile).then((r) => {
      if (active) { setResult(r); setLoading(false); }
    });
    return () => { active = false; };
  }, [loans, profile]);

  if (loading) {
    return (
      <div>
        <p className="label-xs mb-6">AI RECOMMENDATION</p>
        <div style={{ position: 'relative', height: 2, overflow: 'hidden', background: 'var(--color-hairline)', marginBottom: 12 }}>
          <motion.div
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '30%', background: 'var(--color-signal)' }}
            animate={{ x: ['0%', '350%'] }}
            transition={{ duration: 1.0, repeat: Infinity, ease: 'linear' }}
          />
        </div>
        <p className="label-xs" style={{ color: 'var(--color-charcoal)' }}>Generating recommendation...</p>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div>
      <p className="label-xs mb-6">AI RECOMMENDATION</p>

      {/* Pull-quote verdict — Fraunces, large */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        style={{ marginBottom: 28 }}
      >
        <h2 style={{
          fontFamily: 'Fraunces, serif',
          fontSize: 'clamp(28px, 4vw, 44px)',
          fontWeight: 600,
          lineHeight: 1.15,
          color: 'var(--color-ink)',
          letterSpacing: '-0.01em',
        }}>
          "{result.verdict}"
        </h2>
      </motion.div>

      {/* Rationale */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        style={{ fontSize: 15, color: 'var(--color-charcoal)', lineHeight: 1.8, maxWidth: 560, marginBottom: 36 }}
      >
        {result.rationale}
      </motion.p>

      {/* Why / Watch out */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.5 }}
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}
      >
        <div style={{ borderTop: '2px solid #5C7A52', paddingTop: 16 }}>
          <p className="label-xs mb-4" style={{ color: '#5C7A52' }}>WHY</p>
          {result.whyChoose.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ color: '#5C7A52', fontSize: 14, marginTop: 1, flexShrink: 0 }}>✓</span>
              <p style={{ fontSize: 14, color: 'var(--color-ink)', lineHeight: 1.6 }}>{item}</p>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '2px solid var(--color-warn)', paddingTop: 16 }}>
          <p className="label-xs mb-4" style={{ color: 'var(--color-warn)' }}>WATCH OUT</p>
          {result.watchOut.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
              {/* Crosshair/loupe glyph */}
              <svg width={14} height={14} viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 3 }}>
                <circle cx="7" cy="7" r="6" stroke="#B5541F" strokeWidth="1.25" />
                <line x1="1" y1="7" x2="13" y2="7" stroke="#B5541F" strokeWidth="1.25" />
                <circle cx="7" cy="7" r="1.5" fill="#B5541F" />
              </svg>
              <p style={{ fontSize: 14, color: 'var(--color-ink)', lineHeight: 1.6 }}>{item}</p>
            </div>
          ))}
        </div>
      </motion.div>

      <p className="label-xs mt-8" style={{ color: 'var(--color-charcoal)' }}>
        AI-GENERATED — NOT REGULATED FINANCIAL ADVICE
      </p>
    </div>
  );
}
