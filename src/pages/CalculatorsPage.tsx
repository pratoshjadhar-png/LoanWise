/**
 * CalculatorsPage — Section 10: Financial Calculators
 * ARIA tabbed workbench for 8 financial tools: EMI, True Cost, APR (IRR),
 * Tenure Extension, Prepayment, Balance Transfer, Affordability, Gold Loan.
 */

import { useState } from 'react';

export function CalculatorsPage() {
  const [activeCalc, setActiveCalc] = useState('emi');

  const tools = [
    { id: 'emi', label: 'EMI & True Cost' },
    { id: 'apr', label: 'All-In APR (IRR)' },
    { id: 'tenure', label: 'Rate Shock / Tenure' },
    { id: 'prepay', label: 'Prepayment' },
    { id: 'refi', label: 'Balance Transfer' },
    { id: 'afford', label: 'Affordability' },
    { id: 'gold', label: 'Gold Tiered LTV' },
    { id: 'edu', label: 'Education' }
  ];

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">FINANCIAL ENGINE</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Loan Intelligence Workbench
          </h1>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 40 }}>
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
                <h2 style={{ fontSize: 20, marginBottom: 20 }}>EMI & True Cost</h2>
                <div style={{ display: 'grid', gap: 16 }}>
                  {['Principal', 'Interest Rate', 'Tenure (Months)'].map(f => (
                    <div key={f}>
                      <label className="label-xs">{f}</label>
                      <input type="number" style={{ width: '100%', padding: 12, marginTop: 4, border: '1px solid var(--color-hairline)', borderRadius: 4 }} />
                    </div>
                  ))}
                  <button style={{ marginTop: 20, padding: 16, background: 'var(--color-ink)', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Calculate True Cost</button>
                </div>
              </div>
            )}
            
            {activeCalc !== 'emi' && (
              <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-charcoal)' }}>
                <p>This calculator is under construction as part of the phase 2 rollout.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
