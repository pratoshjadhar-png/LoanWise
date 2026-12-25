/**
 * DashboardPage — Section 2 & Section 2.A: Personalized LOANLY Dashboard
 * Overview, quick actions, saved loans & comparisons, recent X-Ray docs, recent calculations,
 * Dec 2026 notifications, recently viewed products.
 */

import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { calculateEMI } from '../engine/financialEngine';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export function DashboardPage() {
  const { state } = useAppStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'active'>('overview');

  const activeLoans = state.activeLoans;
  const comparisons = state.savedComparisons;
  const calculations = state.recentCalculations;
  const xrayDocs = state.xrayHistory;
  const notifications = state.notifications;

  const totalPrincipal = activeLoans.reduce((s, l) => s + l.principal, 0);

  return (
    <div style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 56 }}>
      {/* Header */}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', marginBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <div>
            <p className="label-xs" style={{ letterSpacing: '0.1em' }}>LOANLY DASHBOARD</p>
            <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600, color: 'var(--color-ink)', marginTop: 4 }}>
              Your Loan Command Center
            </h1>
            <p style={{ marginTop: 6, fontSize: 13, color: 'var(--color-charcoal)' }}>
              All your loans, recent checks, and active alerts in one place.
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>TOTAL OUTSTANDING</p>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 24, fontWeight: 600, color: 'var(--color-ink)' }}>{INR(totalPrincipal)}</p>
          </div>
        </div>
      </div>

      {/* Notifications strip */}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', marginBottom: 32 }}>
        {notifications.slice(0, 3).map((n, i) => (
          <div
            key={n.id}
            style={{
              background: n.severity === 'warning' ? 'rgba(181,84,31,0.06)' : 'rgba(198,241,53,0.08)',
              border: n.severity === 'warning' ? '1px solid rgba(181,84,31,0.25)' : '1px solid rgba(198,241,53,0.4)',
              borderRadius: 'var(--radius-sm)',
              padding: '14px 20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              marginBottom: i < 2 ? 10 : 0,
            }}
          >
            <span style={{ color: n.severity === 'warning' ? 'var(--color-warn)' : '#5C7A52', fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600 }}>
              {n.severity === 'warning' ? '⚠' : '✓'}
            </span>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 2 }}>{n.title}</p>
              <p style={{ fontSize: 12, color: 'var(--color-charcoal)', lineHeight: 1.5, margin: 0 }}>{n.detail}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', marginBottom: 32 }}>
        <p className="label-xs mb-3" style={{ letterSpacing: '0.1em' }}>QUICK ACTIONS</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <button className="btn-ink" onClick={() => window.location.assign('/analyze')} style={{ padding: '16px 20px' }}>Analyze a New Loan</button>
          <button className="btn-ink" onClick={() => window.location.assign('/compare')} style={{ padding: '16px 20px' }}>Compare Lenders</button>
          <button className="btn-ink" onClick={() => window.location.assign('/xray')} style={{ padding: '16px 20px' }}>Upload Document X-Ray</button>
          <button className="btn-ink" onClick={() => window.location.assign('/calculators')} style={{ padding: '16px 20px' }}>Run a Calculator</button>
        </div>
      </div>

      {/* Tabs: Overview / Active Loans */}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', marginBottom: 32 }}>
        <div style={{ display: 'flex', gap: 16, borderBottom: '1px solid var(--color-hairline)' }}>
          <button
            onClick={() => setActiveTab('overview')}
            style={{ paddingBottom: 10, borderBottom: activeTab === 'overview' ? '2px solid var(--color-ink)' : 'none', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: activeTab === 'overview' ? 'var(--color-ink)' : 'var(--color-charcoal)' }}>
            Overview
          </button>
          <button
            onClick={() => setActiveTab('active')}
            style={{ paddingBottom: 10, borderBottom: activeTab === 'active' ? '2px solid var(--color-ink)' : 'none', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: activeTab === 'active' ? 'var(--color-ink)' : 'var(--color-charcoal)' }}>
            Active Loans ({activeLoans.length})
          </button>
        </div>
      </div>

      {/* Overview Tab Content */}
      {activeTab === 'overview' && (
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 40 }}>
            {/* Saved Comparisons */}
            <section style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
                <div>
                  <p className="label-xs mb-1" style={{ letterSpacing: '0.1em' }}>Saved Comparisons</p>
                  <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)', margin: 0 }}>Compare your offers</h3>
                </div>
                <button onClick={() => window.location.assign('/compare')} className="label-xs" style={{ textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>View All →</button>
              </div>
              {comparisons.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--color-charcoal)' }}>No saved comparisons yet. Compare two or more lenders and save.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {comparisons.slice(0, 4).map((c, i) => (
                    <div key={c.id || i} style={{ borderBottom: '1px solid var(--color-hairline)', paddingBottom: 8, paddingTop: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ color: 'var(--color-ink)', fontFamily: 'IBM Plex Mono', fontWeight: 600 }}>{c.title || 'Comparison #' + (i + 1)}</span>
                        <span style={{ color: 'var(--color-charcoal)' }}>{c.createdAt || '—'}</span>
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--color-charcoal)', margin: 0 }}>Best: {c.bestLender || '—'} · Lowest true cost: {INR(c.lowestTrueCost)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Calculations */}
            <section style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
                <div>
                  <p className="label-xs mb-1" style={{ letterSpacing: '0.1em' }}>Recent Calculations</p>
                  <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)', margin: 0 }}>Your last checks</h3>
                </div>
                <button onClick={() => window.location.assign('/calculators')} className="label-xs" style={{ textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>View All →</button>
              </div>
              {calculations.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--color-charcoal)' }}>No recent calculations. Run an EMI, APR, or stress-test calculator.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {calculations.slice(0, 4).map((c, i) => (
                    <div key={c.id || i} style={{ borderBottom: '1px solid var(--color-hairline)', paddingBottom: 8, paddingTop: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ color: 'var(--color-ink)', fontFamily: 'IBM Plex Mono', fontWeight: 600 }}>{c.toolName || 'Calculator'}</span>
                        <span style={{ color: 'var(--color-charcoal)' }}>{c.timestamp || '—'}</span>
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--color-charcoal)', margin: 0 }}>{c.summary || '—'}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recent X-Ray Documents */}
          <section style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px 28px', marginBottom: 40 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
              <div>
                <p className="label-xs mb-1" style={{ letterSpacing: '0.1em' }}>Recent X-Ray Documents</p>
                <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)', margin: 0 }}>Scanned sanction letters</h3>
              </div>
              <button onClick={() => window.location.assign('/xray')} className="label-xs" style={{ textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>View All →</button>
            </div>
            {xrayDocs.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--color-charcoal)' }}>No scanned documents yet. Upload a sanction letter or KFS to begin.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
                {xrayDocs.slice(0, 6).map((doc, i) => (
                  <div key={doc.docId || i} style={{ border: '1px solid var(--color-hairline)', padding: '14px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginBottom: 6 }}>{doc.docId || 'Document #' + (i + 1)}</p>
                    <p style={{ fontSize: 12, color: 'var(--color-ink)', fontWeight: 600, marginBottom: 6 }}>{doc.fileName}</p>
                    <p style={{ fontSize: 11, color: 'var(--color-charcoal)', margin: 0 }}>{doc.pageCount} pages · {doc.extractionEngine}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recently Viewed Products */}
          {state.recentlyViewedProducts.length > 0 && (
            <section style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px 28px' }}>
              <p className="label-xs mb-3" style={{ letterSpacing: '0.1em' }}>Recently Viewed Products</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {state.recentlyViewedProducts.map((id) => (
                  <span key={id} style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', padding: '4px 10px', borderRadius: 'var(--radius-sm)' }}>
                    {id}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Active Loans Tab Content */}
      {activeTab === 'active' && (
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {activeLoans.length === 0 ? (
              <p style={{ fontSize: 12, color: 'var(--color-charcoal)' }}>No active loans tracked yet.</p>
            ) : (
              activeLoans.map((loan) => (
                <div key={loan.id} style={{ background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px 24px' }}>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginBottom: 6 }}>{loan.id}</p>
                  <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 4 }}>{loan.lenderName}</h4>
                  <p style={{ fontSize: 12, color: 'var(--color-charcoal)', marginBottom: 14 }}>{loan.productType}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                    <div>
                      <p style={{ fontSize: 10, color: 'var(--color-charcoal)' }}>PRINCIPAL</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>{INR(loan.principal)}</p>
                    </div>
                    <div>
                      <p style={{ fontSize: 10, color: 'var(--color-charcoal)' }}>RATE</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>{loan.annualRate}%</p>
                    </div>
                    <div>
                      <p style={{ fontSize: 10, color: 'var(--color-charcoal)' }}>MONTHS</p>
                      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>{loan.tenureMonths}</p>
                    </div>
                  </div>
                  <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: 'var(--color-charcoal)' }}>
                    Est. EMI: {INR(Math.round(calculateEMI(loan.principal, loan.annualRate, loan.tenureMonths)))}
                  </div>
                  <div style={{ marginTop: 10, fontSize: 10.5, color: 'var(--color-charcoal)' }}>
                    Months paid: {loan.monthsPaid} · Prepaid: {INR(loan.totalPrepaid)} · Rate type: {loan.rateType}
                  </div>
                </div>
              ))
            )}
          </div>
          <div style={{ marginTop: 24 }}>
            <button
              onClick={() => window.location.assign('/calculators')}
              style={{ background: 'none', border: '1px solid var(--color-hairline)', padding: '10px 18px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-charcoal)' }}
            >
              Add a New Active Loan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
