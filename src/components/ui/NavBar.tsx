/**
 * NavBar — Section 18: Navigation (Marketing + In-app).
 * Marketing site: LOANLY wordmark · Product · How It Works · Features · Analyze Loan, Start Analysis →
 * In-app: Overview · My Loans · Compare · Simulator · Documents · AI Advisor
 */

import { useNavigate, useLocation } from 'react-router-dom';
import { LoanlyLogo } from './LoanlyLogo';
import { useAppStore } from '../../store/appStore';

export function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { dispatch } = useAppStore();

  const isApp = location.pathname === '/results' || location.pathname === '/analyze';
  const isResults = location.pathname === '/results';

  const scrollToSection = (id: string) => {
    if (!isResults) {
      navigate('/results');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 200);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 60,
        background: 'var(--color-paper)',
        borderBottom: '1px solid var(--color-hairline)',
      }}
    >
      <div style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '0 24px',
        height: 52,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        {/* Brand Logo */}
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
          <LoanlyLogo size="sm" />
        </button>

        {/* Marketing Navigation */}
        {!isApp && (
          <nav style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <button
              className="btn-ghost"
              style={{ fontSize: 13 }}
              onClick={() => document.getElementById('product')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Product
            </button>
            <button
              className="btn-ghost"
              style={{ fontSize: 13 }}
              onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
            >
              How It Works
            </button>
            <button
              className="btn-ghost"
              style={{ fontSize: 13 }}
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Features
            </button>
            <button
              className="btn-ghost"
              style={{ fontSize: 13 }}
              onClick={() => document.getElementById('compare')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Compare
            </button>
          </nav>
        )}

        {/* In-App Navigation (Results view) */}
        {isResults && (
          <nav style={{ display: 'flex', alignItems: 'center', gap: 18 }} className="hidden md:flex">
            <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => scrollToSection('overview')}>
              Overview
            </button>
            <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => scrollToSection('my-loans')}>
              My Loans
            </button>
            <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => scrollToSection('compare')}>
              Compare
            </button>
            <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => scrollToSection('simulator')}>
              Simulator
            </button>
            <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => scrollToSection('documents')}>
              Documents
            </button>
            <button
              className="btn-ghost"
              style={{ fontSize: 12, color: 'var(--color-signal-ink)', background: 'var(--color-signal)', padding: '2px 8px', borderRadius: 'var(--radius-sm)' }}
              onClick={() => dispatch({ type: 'TOGGLE_AI_ADVISOR' })}
            >
              AI Advisor
            </button>
          </nav>
        )}

        {/* Right CTA Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {!isApp ? (
            <>
              <button
                className="label-xs"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-charcoal)' }}
                onClick={() => {
                  dispatch({ type: 'SET_DEMO_MODE', demo: true });
                  navigate('/analyze');
                }}
              >
                Try Demo
              </button>
              <button className="btn-ink" style={{ fontSize: 13, padding: '8px 18px' }} onClick={() => navigate('/analyze')}>
                Start Analysis →
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                className="label-xs"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-charcoal)' }}
                onClick={() => {
                  dispatch({ type: 'RESET' });
                  navigate('/');
                }}
              >
                ← Exit to Home
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
