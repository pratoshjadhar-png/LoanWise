/**
 * LoanlyLogo — Fraunces wordmark + circular loupe/crosshair glyph.
 */

interface LoanlyLogoProps {
  size?: 'sm' | 'md' | 'lg';
  onFilm?: boolean;
  className?: string;
}

const sizes = {
  sm: { text: 17, mark: 16, gap: 7 },
  md: { text: 22, mark: 20, gap: 9 },
  lg: { text: 32, mark: 30, gap: 12 },
};

export function LoanlyLogo({ size = 'md', onFilm = false, className = '' }: LoanlyLogoProps) {
  const s = sizes[size];
  const ink = onFilm ? '#F7F4EC' : '#15140F';
  const signal = '#C6F135';
  const m = s.mark;
  const cx = m / 2;

  return (
    <div className={`flex items-center select-none ${className}`} style={{ gap: s.gap }}>
      <svg width={m} height={m} viewBox={`0 0 ${m} ${m}`} fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <circle cx={cx} cy={cx} r={cx - 1} stroke={ink} strokeWidth={1.5} />
        <circle cx={cx} cy={cx} r={cx * 0.52} stroke={ink} strokeWidth={1} opacity={0.5} />
        <line x1={1.5} y1={cx} x2={m - 1.5} y2={cx} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
        <circle cx={cx} cy={cx} r={1.5} fill={signal} />
      </svg>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span
          style={{
            fontFamily: 'Fraunces, Georgia, serif',
            fontSize: s.text,
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: ink,
            lineHeight: 1,
          }}
        >
          LOANLY
        </span>
      </div>
    </div>
  );
}

export function LoanlyMark({ size = 24, onFilm = false }: { size?: number; onFilm?: boolean }) {
  const ink = onFilm ? '#F7F4EC' : '#15140F';
  const cx = size / 2;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true">
      <circle cx={cx} cy={cx} r={cx - 1} stroke={ink} strokeWidth={1.5} />
      <circle cx={cx} cy={cx} r={cx * 0.52} stroke={ink} strokeWidth={1} opacity={0.4} />
      <line x1={1.5} y1={cx} x2={size - 1.5} y2={cx} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
      <circle cx={cx} cy={cx} r={2} fill="#C6F135" />
    </svg>
  );
}
