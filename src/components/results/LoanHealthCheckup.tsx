/**
 * LoanHealthCheckup — Section 2.A.2: Loan Health Check-up & Affordability Drift Sparkline
 * Lets user re-scan/update finances months later to observe affordability drift over time.
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { calculateAffordability, formatINR } from '../../engine/financialEngine';
import type { UserProfile } from '../../engine/financialEngine';
import { MonoNumber } from '../ui/MonoNumber';

interface LoanHealthCheckupProps {
  profile: UserProfile;
  emi: number;
}

interface ScorePoint {
  monthLabel: string;
  income: number;
  remainingDebt: number;
  score: number;
  label: string;
}

export function LoanHealthCheckup({ profile, emi }: LoanHealthCheckupProps) {
  const [updatedIncome, setUpdatedIncome] = useState(profile.monthlyIncome || 55000);
  const [monthsElapsed, setMonthsElapsed] = useState(6);
  const [extraSavings, setExtraSavings] = useState(profile.monthlySavings || 15000);

  // Compute baseline
  const baseAff = calculateAffordability(profile, emi);

  // Compute updated health
  const updatedProfile: UserProfile = {
    ...profile,
    monthlyIncome: updatedIncome,
    monthlySavings: extraSavings,
  };
  const currentAff = calculateAffordability(updatedProfile, emi);

  const scoreDrift = currentAff.score - baseAff.score;

  // History timeline points
  const history: ScorePoint[] = [
    {
      monthLabel: 'Month 0 (Sanction)',
      income: profile.monthlyIncome,
      remainingDebt: emi * 36,
      score: baseAff.score,
      label: baseAff.label,
    },
    {
      monthLabel: `Month ${monthsElapsed} (Current Check-up)`,
      income: updatedIncome,
      remainingDebt: Math.max(0, emi * (36 - monthsElapsed)),
      score: currentAff.score,
      label: currentAff.label,
    },
  ];

  return (
    <div style={{ background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">LOAN HEALTH CHECK-UP</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Affordability Drift Over Time
          </h3>
        </div>
        <span
          className="stamp"
          style={{
            color: scoreDrift >= 0 ? '#5C7A52' : 'var(--color-warn)',
            borderColor: scoreDrift >= 0 ? 'rgba(92,122,82,0.3)' : 'rgba(181,84,31,0.3)',
          }}
        >
          {scoreDrift >= 0 ? `+${scoreDrift} PTS DRIFT` : `${scoreDrift} PTS DRIFT`}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Update controls */}
        <div>
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-xs">CURRENT MONTHLY INCOME</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 600 }}>{formatINR(updatedIncome)}</span>
            </div>
            <input
              type="range"
              min={30000}
              max={250000}
              step={5000}
              value={updatedIncome}
              onChange={(e) => setUpdatedIncome(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-xs">MONTHS OF TIMELY EMI REPAYMENTS</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600 }}>{monthsElapsed} Months Paid</span>
            </div>
            <input
              type="range"
              min={1}
              max={36}
              step={1}
              value={monthsElapsed}
              onChange={(e) => setMonthsElapsed(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-xs">MONTHLY SAVINGS BUFFER</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600 }}>{formatINR(extraSavings)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100000}
              step={2500}
              value={extraSavings}
              onChange={(e) => setExtraSavings(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        {/* Drift Timeline & Sparkline Ledger */}
        <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', padding: '20px 24px', borderRadius: 'var(--radius-sm)' }}>
          <p className="label-xs mb-3" style={{ letterSpacing: '0.08em' }}>TRAJECTORY SPARKLINE</p>

          {/* Visual Mini Sparkline Bar */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 80, padding: '10px 0', borderBottom: '1px solid var(--color-hairline)' }}>
            {history.map((pt, idx) => (
              <div key={pt.monthLabel} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: idx === 1 ? '#5C7A52' : 'var(--color-ink)', marginBottom: 4 }}>
                  <MonoNumber value={pt.score} duration={350} />
                </span>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${(pt.score / 100) * 48}px` }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: '100%',
                    maxWidth: 72,
                    background: idx === 1 ? '#C6F135' : 'var(--color-ink)',
                    borderRadius: '1px',
                  }}
                />
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, color: 'var(--color-charcoal)', marginTop: 6 }}>
                  {idx === 0 ? 'SANCTION' : `MO ${monthsElapsed}`}
                </span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="label-xs">REMAINING MONTHLY CASH BUFFER</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 600, color: '#5C7A52' }}>
              <MonoNumber value={Math.max(0, currentAff.remainingCash)} formatINR duration={350} />
            </span>
          </div>

          <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(198,241,53,0.08)', borderLeft: '2px solid var(--color-signal)' }}>
            <p style={{ fontSize: 12, color: 'var(--color-ink)', lineHeight: 1.5 }}>
              {scoreDrift >= 0
                ? `✓ Your financial health improved by +${scoreDrift} points due to higher cash retention and ${monthsElapsed} months of principal amortization.`
                : `⚠ Affordability dropped by ${Math.abs(scoreDrift)} points. Consider exploring balance transfer or partial prepayments.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
