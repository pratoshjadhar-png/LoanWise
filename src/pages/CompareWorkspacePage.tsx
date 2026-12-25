/**
 * CompareWorkspacePage — Section 1: All-Bank Comparison Engine
 * Core workspace for side-by-side deterministic comparison of 2-4 lenders.
 * Features: EMI, Nominal APR, Effective APR, Net Disbursal, Foreclosure Legality,
 * True Cost, Fit Score, and "Save Comparison".
 */

import { useState, useMemo } from 'react';
import { useAppStore } from '../store/appStore';
import { evaluateForeclosureLegality, formatINR } from '../engine/financialEngine';

export function CompareWorkspacePage() {
  const { state, dispatch } = useAppStore();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const compareLoans = useMemo(() => {
    return state.loans.filter(l => selectedIds.includes(l.id));
  }, [state.loans, selectedIds]);

  const toggleLoan = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : (prev.length < 4 ? [...prev, id] : prev)
    );
  };

  const handleSave = () => {
    if (compareLoans.length < 2) return;
    const best = [...compareLoans].sort((a, b) => (a.breakdown?.trueCost || 0) - (b.breakdown?.trueCost || 0))[0];
    dispatch({
      type: 'SAVE_COMPARISON',
      item: {
        id: `COMP-${Date.now()}`,
        title: `${compareLoans.length}-Way Comparison`,
        createdAt: new Date().toISOString().slice(0, 10),
        lenderNames: compareLoans.map(l => l.name),
        bestLender: best.name,
        lowestTrueCost: best.breakdown?.trueCost || 0
      }
    });
    alert('Comparison saved to dashboard.');
  };

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">WORKSPACE</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Comparison Workbench
          </h1>
          <p style={{ fontSize: 16, color: 'var(--color-charcoal)', marginTop: 8, maxWidth: 600 }}>
            Select up to 4 loan offers to run a deterministic truth-test. We calculate the All-In APR (IRR) and total cost difference including hidden GST.
          </p>
        </header>

        {/* Selection Bar */}
        <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)', padding: 24, marginBottom: 40 }}>
          <h3 style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', marginBottom: 16 }}>AVAILABLE OFFERS ({state.loans.length})</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {state.loans.map(l => (
              <button
                key={l.id}
                onClick={() => toggleLoan(l.id)}
                style={{
                  padding: '10px 16px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-ink)',
                  background: selectedIds.includes(l.id) ? 'var(--color-ink)' : 'transparent',
                  color: selectedIds.includes(l.id) ? 'var(--color-paper)' : 'var(--color-ink)',
                  fontFamily: 'IBM Plex Mono',
                  fontSize: 12,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {selectedIds.includes(l.id) ? '✓ ' : '+ '} {l.name}
              </button>
            ))}
            {state.loans.length === 0 && (
              <p style={{ fontSize: 14, color: 'var(--color-charcoal)' }}>No offers analyzed yet. Run a scan first.</p>
            )}
          </div>
        </div>

        {compareLoans.length > 0 ? (
          <>
            <div className="responsive-table-wrap" style={{ marginBottom: 32 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid var(--color-hairline)' }}>
                <thead>
                  <tr style={{ background: 'var(--color-paper-dim)' }}>
                    <th style={{ padding: 16, textAlign: 'left', borderBottom: '2px solid var(--color-ink)', fontSize: 11 }}>METRIC</th>
                    {compareLoans.map(l => (
                      <th key={l.id} style={{ padding: 16, textAlign: 'right', borderBottom: '2px solid var(--color-ink)', borderLeft: '1px solid var(--color-hairline)' }}>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>{l.name}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Monthly EMI</td>
                    {compareLoans.map(l => (
                      <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono', fontWeight: 600 }}>
                        {formatINR(l.breakdown!.emi)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Nominal Interest Rate</td>
                    {compareLoans.map(l => (
                      <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono' }}>
                        {l.input.annualRate}% {l.input.rateType}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Effective APR (All-In)</td>
                    {compareLoans.map(l => (
                      <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono', color: 'var(--color-warn)', fontWeight: 700 }}>
                        {l.breakdown!.effectiveAprPct.toFixed(2)}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Net Disbursal</td>
                    {compareLoans.map(l => (
                      <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono' }}>
                        {formatINR(l.breakdown!.netDisbursed)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Total True Cost</td>
                    {compareLoans.map(l => (
                      <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)', fontFamily: 'IBM Plex Mono', fontWeight: 700 }}>
                        {formatINR(l.breakdown!.trueCost)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Foreclosure Policy</td>
                    {compareLoans.map(l => {
                      const leg = evaluateForeclosureLegality({
                        rateType: l.input.rateType ?? 'floating',
                        borrowerType: l.input.borrowerType ?? 'individual_non_business',
                        foreclosurePct: l.input.foreclosurePct,
                        disclosedInKfs: l.input.disclosedInKfs,
                        outstandingPrincipal: l.breakdown?.principal,
                      });
                      const isViolation = leg.violationDetected;
                      return (
                        <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)', fontSize: 11 }}>
                          <span style={{ 
                            padding: '2px 6px', 
                            borderRadius: 4, 
                            background: isViolation ? 'var(--color-warn)' : '#E8F5E9',
                            color: isViolation ? 'white' : '#2E7D32',
                            fontWeight: 700,
                            marginRight: 6
                          }}>
                            {isViolation ? '⚠ VIOLATION' : 'COMPLIANT'}
                          </span>
                          {leg.explanation}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td style={{ padding: 16, fontSize: 12, fontWeight: 600 }}>Loanly Fit Score</td>
                    {compareLoans.map(l => (
                      <td key={l.id} style={{ padding: 16, textAlign: 'right', borderLeft: '1px solid var(--color-hairline)' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          {l.fitScore ? (
                            <div style={{ textAlign: 'center' }}>
                              <div style={{ fontSize: 24, fontWeight: 800 }}>{l.fitScore}/100</div>
                              <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{l.fitLabel}</div>
                            </div>
                          ) : 'Not scored'}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16 }}>
              <button
                onClick={handleSave}
                style={{
                  padding: '12px 24px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-ink)',
                  color: 'var(--color-paper)',
                  border: 'none',
                  fontFamily: 'IBM Plex Mono',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Save This Comparison
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '100px 0', border: '2px dashed var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
            <p style={{ color: 'var(--color-charcoal)' }}>Select at least one loan offer to begin analysis.</p>
          </div>
        )}
      </div>
    </main>
  );
}
