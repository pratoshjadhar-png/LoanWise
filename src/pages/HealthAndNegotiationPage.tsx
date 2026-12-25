/**
 * HealthAndNegotiationPage — Section 6 & 7: Loan Health Monitor
 * Active Loan Tracking, Health Score, and Negotiation Assistant.
 */

import { useAppStore } from '../store/appStore';
import { formatINR } from '../engine/financialEngine';

export function HealthAndNegotiationPage() {
  const { state } = useAppStore();
  const activeLoan = state.activeLoans[0];

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">MANAGEMENT</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Loan Health Monitor
          </h1>
        </header>
        
        {activeLoan ? (
            <div style={{ display: 'grid', gap: 30 }}>
                <div style={{ background: 'white', padding: 32, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Health: {activeLoan.lenderName}</h3>
                    <div style={{ display: 'flex', gap: 40 }}>
                        <div>
                            <p className="label-xs">EMI PROGRESS</p>
                            <p style={{ fontSize: 24, fontWeight: 800 }}>{activeLoan.monthsPaid} / {activeLoan.tenureMonths} EMIs</p>
                        </div>
                        <div>
                            <p className="label-xs">PRINCIPAL</p>
                            <p style={{ fontSize: 24, fontWeight: 800 }}>{formatINR(activeLoan.principal)}</p>
                        </div>
                        <div>
                            <p className="label-xs">ANNUAL RATE</p>
                            <p style={{ fontSize: 24, fontWeight: 800 }}>{activeLoan.annualRate}%</p>
                        </div>
                    </div>
                </div>

                <div style={{ background: 'var(--color-ink)', color: 'var(--color-paper)', padding: 32, borderRadius: 'var(--radius-md)' }}>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Negotiation Assistant</h3>
                    <p style={{ fontSize: 14, opacity: 0.8, marginBottom: 20 }}>Based on your active loan and Dec 2026 Repo Rate reset, use these points with your lender:</p>
                    <ul style={{ fontSize: 14, lineHeight: 1.6 }}>
                        <li>"My All-In APR is above the market benchmark for verified [H] lenders. Please benchmark my rate against RLLR."</li>
                        <li>"Requesting a waiver or reduction of the processing fee under RBI Fair Lending Practice (Jan 2024)."</li>
                        <li>"Requesting a switch to a lower-reset benchmark without switching fees."</li>
                    </ul>
                    <button style={{ marginTop: 20, padding: '12px 24px', background: 'white', color: 'var(--color-ink)', border: 'none', borderRadius: 4, fontWeight: 700 }}>Download Script</button>
                </div>
            </div>
        ) : (
            <div style={{ padding: 80, textAlign: 'center', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
                <p>Add an active loan in Dashboard to monitor health and unlock negotiation assistant.</p>
            </div>
        )}
      </div>
    </main>
  );
}