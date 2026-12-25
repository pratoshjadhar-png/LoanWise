/**
 * LifeSimulatorPage — Section 5: Life Happens What-If Simulator
 * Deterministic stress-testing tool with mitigation guidance.
 */

import { useState, useMemo } from 'react';
import { useAppStore } from '../store/appStore';

export function LifeSimulatorPage() {
  const { state } = useAppStore();
  const [scenario, setScenario] = useState<'job_loss' | 'rate_shock'>('job_loss');
  
  const activeLoan = state.activeLoans[0] || state.loans[0];

  const simulation = useMemo(() => {
    if (!activeLoan) return null;
    
    // Deterministic mitigation logic
    if (scenario === 'job_loss') {
        const savings = state.profile?.monthlySavings || 0;
        const monthsBuffer = activeLoan.principal > 0 ? Math.floor(savings / (activeLoan.annualRate > 0 ? 1 : 1)) : 0;
        return {
            title: 'Job Loss Mitigation',
            buffer: monthsBuffer,
            mitigation: [
                `Emergency Fund: ${savings > 50000 ? 'Sufficient buffer' : 'Low buffer (Suggest 6mo equivalent)'}`,
                'Negotiation Strategy: Request EMI Moratorium or Tenure Extension',
                'Prepayment Stop: Pause all extra prepayments immediately'
            ]
        };
    } else {
        return {
            title: 'Rate Shock (+100bps)',
            buffer: 0,
            mitigation: [
                'EMI Impact: EMI will increase by ~5% of current EMI',
                'Action: Check KFS for reset-reset flexibility',
                'Refinance: Compare with 0%-foreclosure floating lenders'
            ]
        };
    }
  }, [scenario, activeLoan, state.profile?.monthlySavings]);

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">SIMULATION ENGINE</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Life Happens Simulator
          </h1>
        </header>

        <div style={{ background: 'white', padding: 40, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
          <select value={scenario} onChange={(e) => setScenario(e.target.value as any)} style={{ width: '100%', padding: 12, marginBottom: 20 }}>
            <option value="job_loss">Job Loss Scenario</option>
            <option value="rate_shock">Repo Rate Shock (+100bps)</option>
          </select>

          {simulation ? (
             <div style={{ padding: 30, background: 'var(--color-paper-dim)', borderRadius: 8 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>{simulation.title}</h3>
                <ul style={{ paddingLeft: 20 }}>
                    {simulation.mitigation.map((m, i) => <li key={i} style={{ marginBottom: 8, fontSize: 14 }}>{m}</li>)}
                </ul>
            </div>
          ) : (
            <p>Select an active loan to run simulations.</p>
          )}
        </div>
      </div>
    </main>
  );
}