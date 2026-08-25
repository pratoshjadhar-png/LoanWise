/**
 * AmortizationRadiograph — Section 2.A.1
 * Full month-by-month schedule toggled between:
 * 1. Plain Ledger Table (default)
 * 2. "Film" Radiograph Burn-down View (reusing --film surface)
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { calculateAmortizationSchedule, formatINR } from '../../engine/financialEngine';
import type { LoanInput } from '../../engine/financialEngine';

interface AmortizationRadiographProps {
  input: LoanInput;
  lenderName?: string;
}

export function AmortizationRadiograph({ input, lenderName = 'Active Loan' }: AmortizationRadiographProps) {
  const [viewMode, setViewMode] = useState<'ledger' | 'film'>('ledger');
  const [filterYear, setFilterYear] = useState<number>(1);
  const schedule = calculateAmortizationSchedule(input.principal, input.annualRate, input.tenureMonths);

  const totalYears = Math.ceil(input.tenureMonths / 12);
  const filteredSchedule = schedule.filter(
    (row) => row.month > (filterYear - 1) * 12 && row.month <= filterYear * 12
  );

  return (
    <div style={{ background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '28px' }}>
      {/* Header with Ledger / Film Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">AMORTIZATION RADIOGRAPH</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Principal vs. Interest Over Time
          </h3>
        </div>

        {/* View Toggle */}
        <div style={{ display: 'flex', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
          <button
            onClick={() => setViewMode('ledger')}
            style={{
              padding: '6px 14px',
              fontFamily: 'IBM Plex Mono',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              background: viewMode === 'ledger' ? 'var(--color-ink)' : 'var(--color-paper)',
              color: viewMode === 'ledger' ? 'var(--color-paper)' : 'var(--color-ink)',
              transition: 'all 0.15s ease',
            }}
          >
            Ledger View
          </button>
          <button
            onClick={() => setViewMode('film')}
            style={{
              padding: '6px 14px',
              fontFamily: 'IBM Plex Mono',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              background: viewMode === 'film' ? 'var(--color-film)' : 'var(--color-paper)',
              color: viewMode === 'film' ? 'var(--color-signal)' : 'var(--color-ink)',
              borderLeft: '1px solid var(--color-hairline)',
              transition: 'all 0.15s ease',
            }}
          >
            Film Radiograph
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'ledger' ? (
          /* ─── Ledger Table View ─── */
          <motion.div
            key="ledger"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {/* Year Selector Tabs */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
              {Array.from({ length: totalYears }, (_, i) => i + 1).map((y) => (
                <button
                  key={y}
                  onClick={() => setFilterYear(y)}
                  style={{
                    padding: '4px 12px',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-hairline)',
                    background: filterYear === y ? 'var(--color-signal)' : 'var(--color-paper-dim)',
                    color: filterYear === y ? 'var(--color-signal-ink)' : 'var(--color-ink)',
                  }}
                >
                  Year {y} (Mo {(y - 1) * 12 + 1}–{Math.min(y * 12, input.tenureMonths)})
                </button>
              ))}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: 13, fontFamily: 'IBM Plex Mono' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-ink)', color: 'var(--color-charcoal)', fontSize: 10, letterSpacing: '0.08em' }}>
                    <th style={{ textAlign: 'left', padding: '8px 0', textTransform: 'uppercase' }}>Month</th>
                    <th style={{ padding: '8px 12px', textTransform: 'uppercase' }}>EMI</th>
                    <th style={{ padding: '8px 12px', textTransform: 'uppercase' }}>Principal</th>
                    <th style={{ padding: '8px 12px', textTransform: 'uppercase' }}>Interest</th>
                    <th style={{ padding: '8px 0', textTransform: 'uppercase' }}>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchedule.map((r) => (
                    <tr key={r.month} style={{ borderBottom: '1px solid var(--color-hairline)' }}>
                      <td style={{ textAlign: 'left', padding: '10px 0', fontWeight: 600 }}>Mo {String(r.month).padStart(2, '0')}</td>
                      <td style={{ padding: '10px 12px' }}>{formatINR(r.emi)}</td>
                      <td style={{ padding: '10px 12px', color: '#5C7A52' }}>{formatINR(r.principal)}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--color-warn)' }}>{formatINR(r.interest)}</td>
                      <td style={{ padding: '10px 0', fontWeight: 600 }}>{formatINR(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : (
          /* ─── Film Radiograph View (Reusing --film) ─── */
          <motion.div
            key="film"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="film-inset"
            style={{ padding: '24px', borderRadius: 'var(--radius-film)', position: 'relative' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
              <div>
                <p className="film-label">FILM RADIOGRAPH — LOAN BURN-DOWN</p>
                <p style={{ fontFamily: 'Fraunces, serif', fontSize: 18, color: '#F7F4EC', marginTop: 2 }}>
                  {lenderName} • {formatINR(input.principal)} @ {input.annualRate}%
                </p>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 11, fontFamily: 'IBM Plex Mono' }}>
                <span style={{ color: '#C6F135' }}>■ Principal Repaid</span>
                <span style={{ color: 'rgba(247,244,236,0.5)' }}>■ Remaining Principal</span>
              </div>
            </div>

            {/* Visual Amortization Bars (Every 3 or 6 months sampled) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
              {schedule
                .filter((_, idx) => idx % Math.max(1, Math.floor(input.tenureMonths / 12)) === 0 || idx === schedule.length - 1)
                .map((row) => {
                  const paidPct = Math.min(100, Math.round(((input.principal - row.balance) / input.principal) * 100));
                  return (
                    <div key={row.month} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ width: 48, fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'rgba(247,244,236,0.6)' }}>
                        Mo {row.month}
                      </span>
                      <div style={{ flex: 1, height: 14, background: 'rgba(247,244,236,0.1)', display: 'flex', overflow: 'hidden', borderRadius: 1 }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${paidPct}%` }}
                          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                          style={{ background: '#C6F135' }}
                        />
                      </div>
                      <span style={{ width: 85, fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#F7F4EC', textAlign: 'right' }}>
                        {formatINR(row.balance)}
                      </span>
                    </div>
                  );
                })}
            </div>

            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'rgba(247,244,236,0.45)', marginTop: 20, textAlign: 'center' }}>
              Interest is front-loaded in early installments; principal repayment accelerates after month {Math.round(input.tenureMonths * 0.4)}.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
