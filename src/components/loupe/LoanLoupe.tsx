/**
 * LoanLoupe — THE signature component.
 * A ~160px circular draggable lens over a horizontal loan strip.
 * Outside: plain EMI in ledger style.
 * Inside the lens: film-style true cost breakdown with smooth fluid crossfades.
 * Used in exactly TWO places: landing hero + comparison screen.
 * Full keyboard accessibility + ARIA slider semantics.
 */

import { useRef, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LoanBreakdown } from '../../engine/financialEngine';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export interface LoupeSlot {
  label: string;        // e.g. "Apex Bank — Loan A"
  emi: number;
  breakdown: LoanBreakdown;
}

interface LoanLoupeProps {
  slotA: LoupeSlot;
  slotB: LoupeSlot;
  loupeDiameter?: number; // default 168
  className?: string;
}

// ─── Film interior content (inside the loupe circle) ──────────────────────────

function FilmContent({ slot }: { slot: LoupeSlot }) {
  const b = slot.breakdown;
  const rows = [
    { label: 'True Cost', value: INR(b.trueCost) },
    { label: 'Interest', value: INR(b.totalInterest) },
    { label: 'Fees', value: INR(b.processingFee + b.gst + b.otherFees) },
    { label: '÷ Months', value: `${b.trueCost > 0 ? Math.round(b.trueCost / b.emi) : '—'}` },
  ];

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={slot.label}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.04 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        style={{ padding: '10px 12px', width: '100%' }}
      >
        <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(247,244,236,0.45)', marginBottom: 6 }}>
          {slot.label}
        </p>
        {rows.map((row) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, color: 'rgba(247,244,236,0.45)', letterSpacing: '0.06em' }}>{row.label}</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: row.label === 'True Cost' ? '#C6F135' : 'rgba(247,244,236,0.9)' }}>
              {row.value}
            </span>
          </div>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

// ─── LoanLoupe ────────────────────────────────────────────────────────────────

export function LoanLoupe({ slotA, slotB, loupeDiameter = 168, className = '' }: LoanLoupeProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [loupePct, setLoupePct] = useState(0.5); // 0 = far left, 1 = far right
  const [dragging, setDragging] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 250);
    return () => clearTimeout(timer);
  }, []);

  const updateLoupe = useCallback((clientX: number) => {
    if (!stripRef.current) return;
    const rect = stripRef.current.getBoundingClientRect();
    const pct = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
    setLoupePct(pct);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateLoupe(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateLoupe(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLoupePct((p) => Math.max(0.08, p - 0.05));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLoupePct((p) => Math.min(0.92, p + 0.05));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setLoupePct(0.08);
    } else if (e.key === 'End') {
      e.preventDefault();
      setLoupePct(0.92);
    }
  };

  const r = loupeDiameter / 2;
  const stripHeight = 120;
  const loupeTop = (stripHeight - loupeDiameter) / 2;

  const activeSlot = loupePct < 0.5 ? slotA : slotB;

  return (
    <div className={`loupe-host ${className}`} style={{ userSelect: 'none', touchAction: 'none' }}>
      {/* Instruction */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-charcoal)' }}>
          ← DRAG OR USE ARROW KEYS TO INSPECT →
        </span>
      </div>

      {/* Strip */}
      <div
        ref={stripRef}
        tabIndex={0}
        role="slider"
        aria-label="Interactive Loan Loupe Comparator"
        aria-valuemin={8}
        aria-valuemax={92}
        aria-valuenow={Math.round(loupePct * 100)}
        aria-valuetext={`Inspecting ${activeSlot.label} — True Cost: ${INR(activeSlot.breakdown.trueCost)}, Monthly EMI: ${INR(activeSlot.emi)}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="focus:outline-none focus:ring-2 focus:ring-signal focus:ring-offset-2"
        style={{
          position: 'relative',
          height: stripHeight,
          background: 'var(--color-paper)',
          border: '1px solid var(--color-hairline)',
          overflow: 'hidden',
          borderRadius: 'var(--radius-sm)',
          cursor: dragging ? 'grabbing' : 'grab',
          touchAction: 'none',
        }}
      >
        {/* Left half — Loan A EMI */}
        <div style={{
          position: 'absolute', left: 0, top: 0, width: '50%', height: '100%',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '12px 24px',
          borderRight: '1px solid var(--color-hairline)',
        }}>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 6 }}>
            {slotA.label.toUpperCase()}
          </p>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 28, fontWeight: 600, color: 'var(--color-ink)' }}>
            {INR(slotA.emi)}
          </p>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginTop: 3 }}>
            /month
          </p>
        </div>

        {/* Right half — Loan B EMI */}
        <div style={{
          position: 'absolute', right: 0, top: 0, width: '50%', height: '100%',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '12px 24px',
        }}>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 6 }}>
            {slotB.label.toUpperCase()}
          </p>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 28, fontWeight: 600, color: 'var(--color-ink)' }}>
            {INR(slotB.emi)}
          </p>
          <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginTop: 3 }}>
            /month
          </p>
        </div>

        {/* Center divider label */}
        <div style={{
          position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
          zIndex: 5, pointerEvents: 'none',
        }}>
          <div style={{
            background: 'var(--color-paper)', border: '1px solid var(--color-hairline)',
            padding: '3px 8px', borderRadius: 'var(--radius-sm)',
          }}>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, color: 'var(--color-charcoal)', letterSpacing: '0.1em' }}>
              VS
            </span>
          </div>
        </div>

        {/* ── THE LOUPE ── */}
        {mounted && (
          <div
            style={{
              position: 'absolute',
              top: loupeTop,
              left: `calc(${loupePct * 100}% - ${r}px)`,
              width: loupeDiameter,
              height: loupeDiameter,
              borderRadius: '50%',
              overflow: 'hidden',
              zIndex: 10,
              boxShadow: dragging
                ? '0 6px 32px rgba(21,20,15,0.36), 0 0 0 2px #C6F135'
                : '0 2px 24px rgba(21,20,15,0.28), 0 0 0 2px #15140F',
              transition: dragging ? 'box-shadow 0.15s ease' : 'left 0.15s cubic-bezier(0.16,1,0.3,1), box-shadow 0.15s ease',
              pointerEvents: 'none',
            }}
          >
            {/* Film inset inside the loupe */}
            <div
              className="film-inset"
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
              }}
            >
              <FilmContent slot={activeSlot} />
            </div>

            {/* Crosshair overlay */}
            <svg
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
              width={loupeDiameter}
              height={loupeDiameter}
              viewBox={`0 0 ${loupeDiameter} ${loupeDiameter}`}
            >
              <line x1={r} y1={4} x2={r} y2={loupeDiameter - 4} stroke="rgba(198,241,53,0.3)" strokeWidth={0.75} />
              <line x1={4} y1={r} x2={loupeDiameter - 4} y2={r} stroke="rgba(198,241,53,0.3)" strokeWidth={0.75} />
              <circle cx={r} cy={r} r={r - 2} stroke="rgba(198,241,53,0.4)" strokeWidth={1.5} fill="none" />
              <circle cx={r} cy={r} r={3} fill={dragging ? '#C6F135' : 'rgba(198,241,53,0.75)'} />
            </svg>
          </div>
        )}
      </div>

      {/* Loupe position indicator dots */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginTop: 8 }}>
        {[0.2, 0.4, 0.5, 0.6, 0.8].map((p) => (
          <button
            key={p}
            onClick={() => setLoupePct(p)}
            aria-label={`Position loupe at ${Math.round(p * 100)}%`}
            style={{
              width: 6, height: 6, borderRadius: '50%', border: 'none', padding: 0, cursor: 'pointer',
              background: Math.abs(loupePct - p) < 0.12 ? 'var(--color-ink)' : 'var(--color-hairline)',
              transition: 'background 0.25s cubic-bezier(0.16,1,0.3,1)',
            }}
          />
        ))}
      </div>
    </div>
  );
}
