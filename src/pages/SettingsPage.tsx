/**
 * SettingsPage — Section 11: Privacy & Settings
 * DPDP compliance, local storage persistence, Firebase auth status.
 */

import { useAppStore } from '../store/appStore';

export function SettingsPage() {
  const { dispatch } = useAppStore();

  const handlePurge = () => {
    if (window.confirm('Delete all local data? This cannot be undone.')) {
      dispatch({ type: 'RESET' });
      localStorage.clear();
      window.location.assign('/');
    }
  };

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
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Data Management</h3>
          <p style={{ marginBottom: 20, fontSize: 14, color: 'var(--color-charcoal)' }}>
            All data is stored locally in your browser session. We comply with the Digital Personal Data Protection (DPDP) Act.
          </p>
          
          <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 20, marginTop: 20 }}>
            <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 12 }}>DANGER ZONE</p>
            <button 
              onClick={handlePurge}
              style={{ padding: '12px 24px', background: 'var(--color-warn)', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontWeight: 600 }}
            >
              Purge All Local Data
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
