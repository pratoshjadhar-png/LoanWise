/**
 * ScanLine — Single phosphor scan line that sweeps once on mount.
 * Used exclusively on Film Register surfaces.
 */

import { useEffect, useState } from 'react';

interface ScanLineProps {
  duration?: number; // ms, default 1200
  delay?: number;    // ms
}

export function ScanLine({ duration = 1200, delay = 100 }: ScanLineProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setActive(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  if (!active) return null;

  return (
    <div
      className="scan-line"
      style={{ animationDuration: `${duration}ms` }}
    />
  );
}
