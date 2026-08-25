/**
 * AffordabilityDial — Analog gauge on paper (not film).
 * Needle over arc, four muted zones — no traffic-light colors.
 */

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import type { AffordabilityResult } from '../../engine/financialEngine';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

interface AffordabilityDialProps {
  result: AffordabilityResult;
}

const ZONE_COLORS = {
  COMFORTABLE:  '#5C7A52',
  MANAGEABLE:   '#8A8070',
  RISKY:        '#B5541F',
  UNSUSTAINABLE:'#7A2E22',
};

export function AffordabilityDial({ result }: AffordabilityDialProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });
  const [needleAngle, setNeedleAngle] = useState(-180);
  const rafRef = useRef<number>(0);

  const safeScore = Math.max(0, Math.min(100, result.score || 0));
  const targetAngle = -180 + (safeScore / 100) * 180;
  const zoneColor = ZONE_COLORS[result.label] || '#5C7A52';

  useEffect(() => {
    if (!isInView) return;
    const from = -180;
    const to = targetAngle;
    const duration = 1200;
    const start = performance.now();

    // Damped harmonic needle motion (galvanometer feel)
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

    const delay = setTimeout(() => { rafRef.current = requestAnimationFrame(tick); }, 200);
    return () => { clearTimeout(delay); cancelAnimationFrame(rafRef.current); };
  }, [isInView, targetAngle]);

  const cx = 120, cy = 110, r = 88;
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
    { label: 'RISKY',         start: -135, end: -90,  color: ZONE_COLORS.RISKY },
    { label: 'MANAGEABLE',    start: -90,  end: -36,  color: ZONE_COLORS.MANAGEABLE },
    { label: 'COMFORTABLE',   start: -36,  end: 0,    color: ZONE_COLORS.COMFORTABLE },
  ];

  return (
    <div ref={ref}>
      <p className="label-xs mb-6">AFFORDABILITY ANALYSIS</p>

      <div style={{ display: 'flex', gap: 48, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Dial */}
        <div>
          <svg width={240} height={130} viewBox="0 0 240 130" style={{ overflow: 'visible' }}>
            {/* Band arcs */}
            {BANDS.map((band) => (
              <path key={band.label} d={arcPath(band.start, band.end, r)}
                stroke={band.color} strokeWidth={7} fill="none" strokeLinecap="butt" opacity={0.35} />
            ))}

            {/* Active arc up to needle */}
            <path d={arcPath(-180, needleAngle, r)}
              stroke={zoneColor} strokeWidth={5} fill="none" strokeLinecap="butt" />

            {/* Tick marks */}
            {Array.from({ length: 11 }).map((_, i) => {
              const deg = -180 + i * 18;
              const rad = (deg * Math.PI) / 180;
              const inner = r - 5, outer = r + 5;
              return (
                <line key={i}
                  x1={cx + Math.cos(rad) * inner} y1={cy + Math.sin(rad) * inner}
                  x2={cx + Math.cos(rad) * outer} y2={cy + Math.sin(rad) * outer}
                  stroke="var(--color-hairline)" strokeWidth={1} />
              );
            })}

            {/* Needle */}
            <line x1={cx} y1={cy} x2={nx} y2={ny}
              stroke="var(--color-ink)" strokeWidth={2} strokeLinecap="round" />

            {/* Hub */}
            <circle cx={cx} cy={cy} r={5} fill="var(--color-ink)" />
            <circle cx={cx} cy={cy} r={2.5} fill="var(--color-paper)" />

            {/* Score */}
            <text x={cx} y={cy - 22} textAnchor="middle"
              style={{ fontFamily: 'IBM Plex Mono', fontSize: 28, fontWeight: 600, fill: 'var(--color-ink)' }}>
              {Math.round(result.score)}
            </text>
            <text x={cx} y={cy + 24} textAnchor="middle"
              style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: '0.1em', fill: zoneColor, textTransform: 'uppercase' }}>
              {result.label}
            </text>
          </svg>

          <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 4, letterSpacing: '0.03em', maxWidth: 240 }}>
            LoanWise Estimated Affordability Score — not a regulated financial metric.
          </p>
        </div>

        {/* Ledger breakdown */}
        <div style={{ flex: 1, minWidth: 240 }}>
          {[
            { label: 'Monthly income', value: result.details.income, sign: '' },
            { label: 'Existing EMI', value: result.details.existingEMI, sign: '−' },
            { label: 'New EMI', value: result.details.newEMI, sign: '−' },
            { label: 'Essential expenses', value: result.details.expenses, sign: '−' },
          ].map((row) => (
            <div key={row.label} className="ledger-row">
              <span className="ledger-label">{row.label}</span>
              <span className="ledger-value">{row.sign}{INR(row.value)}</span>
            </div>
          ))}
          <div style={{ borderTop: '1px solid var(--color-ink)', marginTop: 2, paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--color-charcoal)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Est. remaining cash
            </span>
            <span style={{
              fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 600,
              color: result.remainingCash >= 0 ? ZONE_COLORS.COMFORTABLE : ZONE_COLORS.UNSUSTAINABLE,
            }}>
              {INR(result.remainingCash)}
            </span>
          </div>
          <div style={{ marginTop: 10 }}>
            <span className="ledger-label">Debt-to-income ratio</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 600, display: 'block', marginTop: 2 }}>
              {(result.debtToIncomeRatio * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
