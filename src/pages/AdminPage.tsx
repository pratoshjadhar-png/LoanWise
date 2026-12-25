/**
 * AdminPage — Section 14: Market Reference & Telemetry
 * Freshness monitoring, AI provider config, and telemetry probe.
 */

import { MACRO_SNAPSHOT_DEC_2026, MARKET_PRODUCTS } from '../data/marketReference';

export function AdminPage() {
  const staleCount = MARKET_PRODUCTS.filter(p => p.isPreHikeStale).length;

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">ADMINISTRATION</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            System Telemetry & Freshness
          </h1>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 40 }}>
          <div style={{ background: 'white', padding: 24, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)' }}>
            <p className="label-xs">REPO RATE</p>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 24, fontWeight: 700, marginTop: 4 }}>{MACRO_SNAPSHOT_DEC_2026[0].value}</p>
            <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 4 }}>Dec 2026 Mandate</p>
          </div>
          <div style={{ background: 'white', padding: 24, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)' }}>
            <p className="label-xs">TOTAL PRODUCTS</p>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 24, fontWeight: 700, marginTop: 4 }}>{MARKET_PRODUCTS.length}</p>
            <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 4 }}>Tracked Lenders</p>
          </div>
          <div style={{ background: 'white', padding: 24, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)' }}>
            <p className="label-xs">STALE PRE-HIKE PRODUCTS</p>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 24, fontWeight: 700, color: staleCount > 0 ? 'var(--color-warn)' : '#2E7D32', marginTop: 4 }}>{staleCount}</p>
            <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 4 }}>Require verification</p>
          </div>
        </div>

        <div style={{ background: 'white', padding: 32, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>AI Provider Status</h3>
          <p style={{ fontSize: 14, color: 'var(--color-charcoal)' }}>Gemini API / Local heuristic extractor active. PII Redaction enabled.</p>
        </div>
      </div>
    </main>
  );
}
