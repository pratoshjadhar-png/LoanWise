/**
 * MonoNumber — RAF count-up with ultra-smooth deceleration easing.
 * Tabular numerals, zero jitter, fluid 60fps interpolation.
 */

import { useEffect, useRef, useState } from 'react';

interface MonoNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  formatINR?: boolean;
  duration?: number;
  style?: React.CSSProperties;
}

// Smooth cubic-out easing curve
function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

const fmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function MonoNumber({
  value,
  prefix = '',
  suffix = '',
  formatINR = false,
  duration = 750,
  style,
}: MonoNumberProps) {
  const [displayed, setDisplayed] = useState(value);
  const rafRef = useRef<number>(0);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    if (from === to) return;

    const start = performance.now();
    cancelAnimationFrame(rafRef.current);

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = easeOutQuart(t);
      const current = Math.round(from + (to - from) * eased);
      setDisplayed(current);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplayed(to);
        prevRef.current = to;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  const text = formatINR
    ? '₹' + fmt.format(displayed)
    : `${prefix}${fmt.format(displayed)}${suffix}`;

  return (
    <span
      data-mono
      style={{
        fontFamily: 'IBM Plex Mono, monospace',
        fontFeatureSettings: '"tnum"',
        display: 'inline-block',
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      {text}
    </span>
  );
}
