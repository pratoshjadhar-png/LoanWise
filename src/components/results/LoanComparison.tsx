/**
 * LoanComparison — Two loan strips + LoanLoupe (its second and final home).
 * Below: static accessibility ledger table.
 */


import { LoanLoupe } from '../loupe/LoanLoupe';
import type { LoanEntry } from '../../store/appStore';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

interface LoanComparisonProps {
  loans: LoanEntry[];
  selectedIndex?: number;
  onSelectLoan?: (i: number) => void;
}

const ROWS = [
  { key: 'principal',          label: 'Loan Amount' },
  { key: 'emi',                label: 'Monthly EMI' },
  { key: 'totalInterest',      label: 'Total Interest' },
  { key: 'processingFee',      label: 'Processing Fee' },
  { key: 'trueCost',           label: 'True Cost' },
  { key: 'costAbovePrincipal', label: 'Cost Above Principal' },
];

export function LoanComparison({ loans, selectedIndex = 0, onSelectLoan }: LoanComparisonProps) {
  const loanA = loans[0];
  const loanB = loans[1] || loans[0];

  const isBetterA = (key: string) => {
    const a = (loanA.breakdown as Record<string,number> | undefined)?.[key] ?? 0;
    const b = (loanB.breakdown as Record<string,number> | undefined)?.[key] ?? 0;
    if (a === b) return null;
    return a < b ? 'A' : 'B';
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 24 }}>
        <p className="label-xs">LOAN COMPARISON</p>
        <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
          Drag the lens to inspect
        </p>
      </div>

      {/* THE LOUPE — second and final appearance */}
      {loanA.breakdown && loanB.breakdown && (
        <div style={{ marginBottom: 40 }}>
          <LoanLoupe
            slotA={{ label: loanA.name, emi: loanA.breakdown.emi, breakdown: loanA.breakdown }}
            slotB={{ label: loanB.name, emi: loanB.breakdown.emi, breakdown: loanB.breakdown }}
            loupeDiameter={168}
          />
        </div>
      )}

      {/* Static ledger table — accessibility + non-drag fallback */}
      <div style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
        {/* Headers */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', background: 'var(--color-paper-dim)' }}>
          <div style={{ padding: '10px 16px', borderRight: '1px solid var(--color-hairline)' }}></div>
          {[loanA, loanB].map((loan, i) => (
            <div
              key={loan.id}
              onClick={() => onSelectLoan?.(i)}
              style={{
                padding: '10px 16px',
                borderRight: i === 0 ? '1px solid var(--color-hairline)' : 'none',
                cursor: 'pointer',
                background: selectedIndex === i ? 'rgba(198,241,53,0.08)' : 'transparent',
                borderBottom: selectedIndex === i ? '2px solid var(--color-signal)' : '2px solid transparent',
              }}
            >
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', color: 'var(--color-ink)' }}>
                {loan.name}
              </p>
              {loan.fitScore !== undefined && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: selectedIndex === i ? '#5C7A52' : 'var(--color-charcoal)', marginTop: 2 }}>
                  Fit Score: {loan.fitScore}/100
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Data rows */}
        {ROWS.map((row) => {
          const aVal = (loanA.breakdown as Record<string,number> | undefined)?.[row.key] ?? 0;
          const bVal = (loanB.breakdown as Record<string,number> | undefined)?.[row.key] ?? 0;
          const better = isBetterA(row.key);

          return (
            <div key={row.key} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', borderTop: '1px solid var(--color-hairline)' }}>
              <div style={{ padding: '10px 16px', borderRight: '1px solid var(--color-hairline)' }}>
                <span className="label-xs" style={{ color: 'var(--color-charcoal)' }}>{row.label}</span>
              </div>
              {[{ val: aVal, who: 'A' }, { val: bVal, who: 'B' }].map(({ val, who }, i) => (
                <div key={who} style={{
                  padding: '10px 16px',
                  borderRight: i === 0 ? '1px solid var(--color-hairline)' : 'none',
                  background: better === who && row.key !== 'principal' ? 'rgba(92,122,82,0.05)' : 'transparent',
                }}>
                  <span style={{
                    fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: row.key === 'trueCost' ? 700 : 500,
                    color: better === who && row.key !== 'principal' ? '#5C7A52' : 'var(--color-ink)',
                  }}>
                    {INR(val)}
                  </span>
                  {better === who && row.key !== 'principal' && (
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, color: '#5C7A52', marginLeft: 6, letterSpacing: '0.06em' }}>
                      LOWER ↓
                    </span>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <p style={{ marginTop: 10, fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
        Click a column header to select · Lower is better (highlighted green)
      </p>
    </div>
  );
}
