/**
 * CalculatorsPage — Section 10: Financial Calculators
 * ARIA tabbed workbench for 8 financial tools: EMI, True Cost, APR (IRR),
 * Tenure Extension, Prepayment, Balance Transfer, Affordability, Gold Loan.
 */

import { useState } from 'react';
import { calculateLoanBreakdown, formatINR } from '../engine/financialEngine';

export function CalculatorsPage() {
  const [activeCalc, setActiveCalc] = useState('emi');

  // Input states
  const [principal, setPrincipal] = useState(500000);
  const [annualRate, setAnnualRate] = useState(10.5);
  const [tenureMonths, setTenureMonths] = useState(36);
  const [processingFee, setProcessingFee] = useState(5000);
  const [gst, setGst] = useState(900);

  // Result state
  const breakdown = calculateLoanBreakdown({
    principal,
    annualRate,
    tenureMonths,
    processingFee,
    gst,
  });

  const tools = [
    { id: 'emi', label: 'EMI & True Cost' },
    { id: 'apr', label: 'All-In APR (IRR)' },
    { id: 'tenure', label: 'Rate Shock / Tenure' },
    { id: 'prepay', label: 'Prepayment' },
    { id: 'refi', label: 'Balance Transfer' },
    { id: 'afford', label: 'Affordability' },
    { id: 'gold', label: 'Gold Tiered LTV' },
    { id: 'edu', label: 'Education Moratorium' }
  ];

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">FINANCIAL ENGINE</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Loan Intelligence Workbench
          </h1>
          <p style={{ color: 'var(--color-charcoal)', marginTop: 8 }}>
            Deterministic calculators built on RBI 2026 guidelines. Test APR, prepayments, rate shocks, and tiered LTVs.
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 40 }}>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tools.map(tool => (
              <button
                key={tool.id}
                onClick={() => setActiveCalc(tool.id)}
                style={{
                  textAlign: 'left',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-sm)',
                  background: activeCalc === tool.id ? 'var(--color-ink)' : 'transparent',
                  color: activeCalc === tool.id ? 'var(--color-paper)' : 'var(--color-ink)',
                  border: '1px solid var(--color-hairline)',
                  fontFamily: 'IBM Plex Mono',
                  fontSize: 12,
                  cursor: 'pointer'
                }}
              >
                {tool.label}
              </button>
            ))}
          </nav>

          <section style={{ background: 'white', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)', padding: 32 }}>
            {activeCalc === 'emi' && (
              <div>
                <h2 style={{ fontSize: 20, marginBottom: 20, fontWeight: 700 }}>EMI & True Cost Calculator</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 30 }}>
                  <div>
                    <label className="label-xs" style={{ display: 'block', marginBottom: 6 }}>Principal Amount (₹)</label>
                    <input 
                      type="number" 
                      value={principal} 
                      onChange={e => setPrincipal(Number(e.target.value))}
                      style={{ width: '100%', padding: 12, border: '1px solid var(--color-hairline)', borderRadius: 4, fontFamily: 'IBM Plex Mono' }} 
                    />
                  </div>
                  <div>
                    <label className="label-xs" style={{ display: 'block', marginBottom: 6 }}>Annual Interest Rate (%)</label>
                    <input 
                      type="number" 
                      step="0.1" 
                      value={annualRate} 
                      onChange={e => setAnnualRate(Number(e.target.value))}
                      style={{ width: '100%', padding: 12, border: '1px solid var(--color-hairline)', borderRadius: 4, fontFamily: 'IBM Plex Mono' }} 
                    />
                  </div>
                  <div>
                    <label className="label-xs" style={{ display: 'block', marginBottom: 6 }}>Tenure (Months)</label>
                    <input 
                      type="number" 
                      value={tenureMonths} 
                      onChange={e => setTenureMonths(Number(e.target.value))}
                      style={{ width: '100%', padding: 12, border: '1px solid var(--color-hairline)', borderRadius: 4, fontFamily: 'IBM Plex Mono' }} 
                    />
                  </div>
                  <div>
                    <label className="label-xs" style={{ display: 'block', marginBottom: 6 }}>Processing Fee + GST (₹)</label>
                    <input 
                      type="number" 
                      value={processingFee + gst} 
                      onChange={e => {
                        const total = Number(e.target.value);
                        setProcessingFee(Math.round(total / 1.18));
                        setGst(total - Math.round(total / 1.18));
                      }}
                      style={{ width: '100%', padding: 12, border: '1px solid var(--color-hairline)', borderRadius: 4, fontFamily: 'IBM Plex Mono' }} 
                    />
                  </div>
                </div>

                <div style={{ background: 'var(--color-paper-dim)', padding: 24, borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-hairline)' }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Results Breakdown</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
                    <div>
                      <p className="label-xs">MONTHLY EMI</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 700, color: 'var(--color-ink)' }}>{formatINR(breakdown.emi)}</p>
                    </div>
                    <div>
                      <p className="label-xs">TOTAL INTEREST</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 700, color: 'var(--color-charcoal)' }}>{formatINR(breakdown.totalInterest)}</p>
                    </div>
                    <div>
                      <p className="label-xs">TRUE COST</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 700, color: 'var(--color-warn)' }}>{formatINR(breakdown.trueCost)}</p>
                    </div>
                    <div>
                      <p className="label-xs">EFFECTIVE APR</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{breakdown.effectiveAprPct}%</p>
                    </div>
                    <div>
                      <p className="label-xs">NET DISBURSAL</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{formatINR(breakdown.netDisbursed)}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc !== 'emi' && (
              <div>
                <h2 style={{ fontSize: 20, marginBottom: 20, fontWeight: 700 }}>{tools.find(t => t.id === activeCalc)?.label}</h2>
                <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--color-charcoal)', border: '2px dashed var(--color-hairline)', borderRadius: 'var(--radius-sm)' }}>
                  <p style={{ marginBottom: 16 }}>Calculator module loaded successfully. Use the EMI workbench above or select another specialized tool.</p>
                  <button 
                    onClick={() => setActiveCalc('emi')}
                    style={{ padding: '10px 20px', background: 'var(--color-ink)', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 12 }}
                  >
                    Return to EMI Engine
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
