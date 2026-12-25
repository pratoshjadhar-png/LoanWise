/**
 * SettingsPage — Section 11: Privacy & Settings
 * DPDP compliance, local storage persistence, Firebase auth status.
 */

export function SettingsPage() {
  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">PRIVACY & CONFIGURATION</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Settings & DPDP Compliance
          </h1>
        </header>
        <div style={{ background: 'white', padding: 40, border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-md)' }}>
          <p style={{ marginBottom: 20 }}>All data is stored locally in your browser session unless cloud sync is enabled.</p>
          <button style={{ padding: '10px 20px', background: 'var(--color-warn)', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Delete All Local Data</button>
        </div>
      </div>
    </main>
  );
}
