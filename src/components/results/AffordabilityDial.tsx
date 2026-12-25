/**
 * AffordabilityDial — Analog gauge on paper + Dec 2026 Floating Rate-Shock Stress Test (+50/+100/+150 bps).
 */

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { calculateRateShockStressTest, formatINR, type AffordabilityResult, type UserProfile } from '../../engine/financialEngine';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

interface AffordabilityDialProps {
  result: AffordabilityResult;
  profile?: UserProfile;
  principal?: number;
  annualRate?: number;
  tenureMonths?: number;
  rateType?: 'floating' | 'fixed' | 'hybrid';
}

const ZONE_COLORS = {
  COMFORTABLE: '#3F6A38',
  MANAGEABLE: '#6D6659',
  RISKY: '#A64B17',
  UNSUSTAINABLE: '#8C1D18',
};

export function AffordabilityDial({
  result,
  profile,
  principal,
  annualRate,
  tenureMonths,
  rateType = 'floating',
}: AffordabilityDialProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });
  const [needleAngle, setNeedleAngle] = useState(-180);
  const rafRef = useRef<number>(0);

  const safeScore = Math.max(0, Math.min(100, result.score || 0));
  const targetAngle = -180 + (safeScore / 100) * 180;
  const zoneColor = ZONE_COLORS[result.label] || '#3F6A38';

  useEffect(() => {
    if (!isInView) return;
    const from = -180;
    const to = targetAngle;
    const duration = 1000;
    const start = performance.now();

    const ease = (t: number) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      return 1 - Math.exp(-6 * t) * Math.cos(4 * t);
    };

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setNeedleAngle(from + (to - from) * ease(t));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else setNeedleAngle(to);
    };

    const delay = setTimeout(() => {
      rafRef.current = requestAnimationFrame(tick);
    }, 150);
    return () => {
      clearTimeout(delay);
      cancelAnimationFrame(rafRef.current);
    };
  }, [isInView, targetAngle]);

  const cx = 120;
  const cy = 110;
  const r = 88;
  const needleRad = (needleAngle * Math.PI) / 180;
  const nx = cx + Math.cos(needleRad) * (r - 10);
  const ny = cy + Math.sin(needleRad) * (r - 10);

  const arcPath = (startDeg: number, endDeg: number, radius: number) => {
    const s = (startDeg * Math.PI) / 180;
    const e = (endDeg * Math.PI) / 180;
    const x1 = cx + Math.cos(s) * radius;
    const y1 = cy + Math.sin(s) * radius;
    const x2 = cx + Math.cos(e) * radius;
    const y2 = cy + Math.sin(e) * radius;
    const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
  };

  const BANDS = [
    { label: 'UNSUSTAINABLE', start: -180, end: -135, color: ZONE_COLORS.UNSUSTAINABLE },
    { label: 'RISKY', start: -135, end: -90, color: ZONE_COLORS.RISKY },
    { label: 'MANAGEABLE', start: -90, end: -36, color: ZONE_COLORS.MANAGEABLE },
    { label: 'COMFORTABLE', start: -36, end: 0, color: ZONE_COLORS.COMFORTABLE },
  ];

  const shockRows =
    rateType === 'floating' && profile && principal && annualRate && tenureMonths
      ? calculateRateShockStressTest(profile, principal, annualRate, tenureMonths, [50, 100, 150])
      : [];

  return (
    <div ref={ref}>
      <p className="label-xs mb-6">AFFORDABILITY & RATE-SHOCK STRESS TEST</p>

      <div style={{ display: 'flex', gap: 44, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <svg
            width={240}
            height={130}
            viewBox="0 0 240 130"
            role="img"
            aria-label={`Affordability score ${Math.round(result.score)} out of 100: ${result.label}`}
            style={{ overflow: 'visible' }}
          >
            {BANDS.map((band) => (
              <path key={band.label} d={arcPath(band.start, band.end, r)} stroke={band.color} strokeWidth={7} fill="none" opacity={0.35} />
            ))}
            <path d={arcPath(-180, needleAngle, r)} stroke={zoneColor} strokeWidth={5} fill="none" />
            {Array.from({ length: 11 }).map((_, i) => {
              const deg = -180 + i * 18;
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(rad) * (r - 5)}
                  y1={cy + Math.sin(rad) * (r - 5)}
                  x2={cx + Math.cos(rad) * (r + 5)}
                  y2={cy + Math.sin(rad) * (r + 5)}
                  stroke="var(--color-hairline)"
                  strokeWidth={1}
                />
              );
            })}
            <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--color-ink)" strokeWidth={2} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={5} fill="var(--color-ink)" />
            <circle cx={cx} cy={cy} r={2.5} fill="var(--color-paper)" />
            <text x={cx} y={cy - 22} textAnchor="middle" style={{ fontFamily: 'IBM Plex Mono', fontSize: 28, fontWeight: 600, fill: 'var(--color-ink)' }}>
              {Math.round(result.score)}
            </text>
            <text x={cx} y={cy + 24} textAnchor="middle" style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: '0.1em', fill: zoneColor, textTransform: 'uppercase' }}>
              {result.label}
            </text>
          </svg>

          <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 6, maxWidth: 250 }}>
            LOANLY FOIR-style internal affordability metric — not a regulated credit score or bank underwriting decision.
          </p>
        </div>

        <div style={{ flex: 1, minWidth: 260 }}>
          {[
            { label: 'Monthly income', value: result.details.income, sign: '' },
            { label: 'Existing EMI obligations', value: result.details.existingEMI, sign: '−' },
            { label: 'Proposed new EMI', value: result.details.newEMI, sign: '−' },
            { label: 'Essential expenses', value: result.details.expenses, sign: '−' },
          ].map((row) => (
            <div key={row.label} className="ledger-row">
              <span className="ledger-label">{row.label}</span>
              <span className="ledger-value">
                {row.sign}
                {INR(row.value)}
              </span>
            </div>
          ))}
          <div style={{ borderTop: '1px solid var(--color-ink)', marginTop: 2, paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="label-xs">Est. remaining cash</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 600, color: result.remainingCash >= 0 ? ZONE_COLORS.COMFORTABLE : ZONE_COLORS.UNSUSTAINABLE }}>
              {INR(result.remainingCash)}
            </span>
          </div>
          <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
            <span className="ledger-label">Debt-to-income ratio (FOIR)</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600 }}>
              {(result.debtToIncomeRatio * 100).toFixed(1)}%
            </span>
          </div>

          {/* Floating Loan Rate-Shock Stress Table */}
          {shockRows.length > 0 && (
            <div style={{ marginTop: 20, padding: '14px 16px', background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)' }}>
              <p className="label-xs mb-2" style={{ color: 'var(--color-warn)' }}>
                FLOATING RATE-SHOCK STRESS TEST (POST-DEC 2026 TIGHTENING)
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {shockRows.map((s) => (
                  <div key={s.shockBps} style={{ padding: '8px 10px', background: 'var(--color-paper)', border: '1px solid var(--color-hairline)' }}>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, fontWeight: 600, color: 'var(--color-charcoal)' }}>
                      +{s.shockBps} BPS ({s.stressedRatePct}%)
                    </p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600, color: 'var(--color-ink)', marginTop: 2 }}>
                      {formatINR(s.stressedEmi)}/mo
                    </p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: ZONE_COLORS[s.affordability.label] }}>
                      Score {s.affordability.score} ({s.affordability.label})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
