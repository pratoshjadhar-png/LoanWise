/**
 * LoanlyLogo — Fraunces wordmark + circular loupe/crosshair glyph.
 * The mark reads as magnifying lens + camera aperture + rangefinder scope.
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
      {/* Loupe/crosshair mark */}
      <svg width={m} height={m} viewBox={`0 0 ${m} ${m}`} fill="none" style={{ flexShrink: 0 }}>
        {/* Outer ring */}
        <circle cx={cx} cy={cx} r={cx - 1} stroke={ink} strokeWidth={1.5} />
        {/* Inner ring */}
        <circle cx={cx} cy={cx} r={cx * 0.52} stroke={ink} strokeWidth={1} opacity={0.5} />
        {/* Crosshair — single horizontal line */}
        <line x1={1.5} y1={cx} x2={m - 1.5} y2={cx} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
        {/* Center dot in signal color */}
        <circle cx={cx} cy={cx} r={1.5} fill={signal} />
      </svg>

      {/* Wordmark */}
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
        LoanWise
      </span>
    </div>
  );
}

/** Standalone mark — for favicon / icon-only contexts */
export function LoanlyMark({ size = 24, onFilm = false }: { size?: number; onFilm?: boolean }) {
  const ink = onFilm ? '#F7F4EC' : '#15140F';
  const cx = size / 2;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
      <circle cx={cx} cy={cx} r={cx - 1} stroke={ink} strokeWidth={1.5} />
      <circle cx={cx} cy={cx} r={cx * 0.52} stroke={ink} strokeWidth={1} opacity={0.4} />
      <line x1={1.5} y1={cx} x2={size - 1.5} y2={cx} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
      <circle cx={cx} cy={cx} r={2} fill="#C6F135" />
    </svg>
  );
}
