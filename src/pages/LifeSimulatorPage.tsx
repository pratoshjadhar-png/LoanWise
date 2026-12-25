/**
 * LifeSimulatorPage — Section 5: Life Happens What-If Simulator
 * Deterministic stress-testing tool.
 */

import { useState } from 'react';

export function LifeSimulatorPage() {
  const [scenario, setScenario] = useState('job_loss');

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">SIMULATION ENGINE</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Life Happens Simulator
          </h1>
          <p style={{ color: 'var(--color-charcoal)' }}>Stress-test your loan against life's uncertainties.</p>
        </header>

        <div style={{ background: 'white', padding: 40, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
          <select value={scenario} onChange={(e) => setScenario(e.target.value)} style={{ width: '100%', padding: 12, marginBottom: 20 }}>
            <option value="job_loss">Job Loss / Pay Cut</option>
            <option value="repo_shock">Repo Rate Shock (+100bps)</option>
            <option value="emergency">Emergency Medical Expense</option>
          </select>
          <div style={{ padding: 60, textAlign: 'center', border: '2px dashed var(--color-hairline)' }}>
            <p style={{ color: 'var(--color-charcoal)' }}>Select a scenario to analyze mitigation strategies.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
