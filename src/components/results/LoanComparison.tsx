/**
 * LoanComparison — Loan Loupe comparator + multi-lender ledger matrix.
 * Shows nominal/effective APR, foreclosure legality badge, and mobile-responsive cards.
 */

import { useState } from 'react';
import { LoanLoupe } from '../loupe/LoanLoupe';
import { evaluateForeclosureLegality } from '../../engine/financialEngine';
import type { LoanEntry } from '../../store/storeTypes';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const pct = (n: number) => Number(n.toFixed(2)) + '%';

interface LoanComparisonProps {
  loans: LoanEntry[];
  selectedIndex?: number;
  onSelectLoan?: (i: number) => void;
}

const ROWS = [
  { key: 'principal', label: 'Loan Principal', format: INR },
  { key: 'emi', label: 'Monthly EMI', format: INR },
  { key: 'nominalAprPct', label: 'Nominal APR (IRR)', format: pct },
  { key: 'effectiveAprPct', label: 'Effective APR', format: pct },
  { key: 'totalInterest', label: 'Total Interest', format: INR },
  { key: 'processingFee', label: 'Processing Fee', format: INR },
  { key: 'trueCost', label: 'True Cost', format: INR },
  { key: 'costAbovePrincipal', label: 'Cost Above Principal', format: INR },
];

export function LoanComparison({ loans, selectedIndex = 0, onSelectLoan }: LoanComparisonProps) {
  const foreclosureRows = loans.map((l) =>
    evaluateForeclosureLegality({
      rateType: l.input.rateType ?? 'floating',
      borrowerType: l.input.borrowerType ?? 'individual_non_business',
      foreclosurePct: l.input.foreclosurePct,
      disclosedInKfs: l.input.disclosedInKfs,
      outstandingPrincipal: l.breakdown?.principal,
    })
  );
  const [loupeIndexA, setLoupeIndexA] = useState(0);
  const [loupeIndexB, setLoupeIndexB] = useState(1);

  const loanA = loans[loupeIndexA] || loans[0];
  const loanB = loans[loupeIndexB] || loans[1] || loans[0];

  const handleToggleLoupeLender = (idx: number) => {
    if (idx === loupeIndexA) return;
    if (idx === loupeIndexB) {
      setLoupeIndexB(loupeIndexA);
      setLoupeIndexA(idx);
    } else {
      setLoupeIndexB(idx);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">LOAN COMPARISON MATRIX</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            The Loupe & Multi-Lender Ledger
          </h3>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span className="label-xs" style={{ marginRight: 4 }}>LOUPE PAIR:</span>
          {loans.map((loan, idx) => (
            <button
              key={loan.id}
              onClick={() => handleToggleLoupeLender(idx)}
              style={{
                fontFamily: 'IBM Plex Mono',
                fontSize: 10,
                padding: '4px 8px',
                border: '1px solid var(--color-hairline)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                background: loupeIndexA === idx || loupeIndexB === idx ? 'var(--color-ink)' : 'var(--color-paper-dim)',
                color: loupeIndexA === idx || loupeIndexB === idx ? 'var(--color-paper)' : 'var(--color-ink)',
              }}
            >
              {loan.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* THE LOUPE — second and final appearance */}
      {loanA.breakdown && loanB.breakdown && (
        <div style={{ marginBottom: 36 }}>
          <LoanLoupe
            slotA={{ label: loanA.name, emi: loanA.breakdown.emi, breakdown: loanA.breakdown }}
            slotB={{ label: loanB.name, emi: loanB.breakdown.emi, breakdown: loanB.breakdown }}
            loupeDiameter={168}
          />
        </div>
      )}

      {/* Static 3-Way Ledger Matrix — Accessibility + Multi-offer view */}
      <div className="responsive-table-wrap" style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
        {/* Table Headers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `1.2fr repeat(${loans.length}, 1fr)`,
            background: 'var(--color-paper-dim)',
            borderBottom: '2px solid var(--color-ink)',
          }}
        >
          <div style={{ padding: '12px 16px', borderRight: '1px solid var(--color-hairline)' }}>
            <span className="label-xs" style={{ letterSpacing: '0.1em' }}>DIAGNOSTIC METRIC</span>
          </div>
          {loans.map((loan, i) => (
            <div
              key={loan.id}
              onClick={() => onSelectLoan?.(i)}
              style={{
                padding: '12px 16px',
                borderRight: i < loans.length - 1 ? '1px solid var(--color-hairline)' : 'none',
                cursor: 'pointer',
                background: selectedIndex === i ? 'rgba(198,241,53,0.1)' : 'transparent',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: 'var(--color-ink)' }}>
                  {loan.name}
                </p>
                {selectedIndex === i && <span className="stamp" style={{ fontSize: 8 }}>ACTIVE</span>}
              </div>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', marginTop: 2 }}>
                {loan.input.annualRate}% p.a. • {loan.input.tenureMonths} mo
              </p>
            </div>
          ))}
        </div>

        {/* Data Rows */}
        {ROWS.map((row) => {
          const values = loans.map((l) => (l.breakdown as Record<string, number> | undefined)?.[row.key] ?? 0);
          const minVal = Math.min(...values);

          return (
            <div
              key={row.key}
              style={{
                display: 'grid',
                gridTemplateColumns: `1.2fr repeat(${loans.length}, 1fr)`,
                borderTop: '1px solid var(--color-hairline)',
              }}
            >
              <div style={{ padding: '11px 16px', borderRight: '1px solid var(--color-hairline)', background: 'var(--color-paper)' }}>
                <span className="label-xs" style={{ color: 'var(--color-charcoal)' }}>{row.label}</span>
              </div>
              {loans.map((loan, i) => {
                const val = (loan.breakdown as Record<string, number> | undefined)?.[row.key] ?? 0;
                const isBest = val === minVal && row.key !== 'principal';

                return (
                  <div
                    key={loan.id}
                    style={{
                      padding: '11px 16px',
                      borderRight: i < loans.length - 1 ? '1px solid var(--color-hairline)' : 'none',
                      textAlign: 'right',
                      background: selectedIndex === i ? 'rgba(198,241,53,0.03)' : 'transparent',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'IBM Plex Mono',
                        fontSize: 13,
                        fontWeight: isBest || row.key === 'trueCost' ? 600 : 400,
                        color: isBest ? '#5C7A52' : row.key === 'trueCost' ? 'var(--color-ink)' : 'var(--color-charcoal)',
                      }}
                    >
                      {row.format(val)} {isBest && '✓'}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}

        {/* Foreclosure Legality Row */}
        <div style={{ display: 'grid', gridTemplateColumns: `1.2fr repeat(${loans.length}, 1fr)`, borderTop: '2px solid var(--color-ink)' }}>
          <div style={{ padding: '12px 16px', borderRight: '1px solid var(--color-hairline)', background: 'var(--color-paper)' }}>
            <span className="label-xs" style={{ color: 'var(--color-warn)' }}>FORECLOSURE / PREPAYMENT LEGALITY (RBI 2025)</span>
          </div>
          {loans.map((loan, i) => {
            const fc = foreclosureRows[i];
            const ok = !fc.violationDetected;
            return (
              <div
                key={loan.id}
                style={{
                  padding: '12px 16px',
                  borderRight: i < loans.length - 1 ? '1px solid var(--color-hairline)' : 'none',
                  textAlign: 'right',
                  background: selectedIndex === i ? 'rgba(198,241,53,0.03)' : 'transparent',
                }}
              >
                <span
                  style={{
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 11,
                    fontWeight: 600,
                    color: ok ? '#5C7A52' : 'var(--color-warn)',
                    background: ok ? 'rgba(92,122,82,0.08)' : 'rgba(181,84,31,0.1)',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${ok ? 'rgba(92,122,82,0.3)' : 'rgba(181,84,31,0.3)'}`,
                    display: 'inline-block',
                  }}
                >
                  {ok ? 'COMPLIANT' : '⚠ VIOLATION'}
                </span>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, color: 'var(--color-charcoal)', marginTop: 4, lineHeight: 1.4 }}>
                  {fc.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
