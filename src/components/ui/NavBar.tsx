/**
 * NavBar — Accessible primary navigation across all LOANLY modules.
 * Desktop top bar + accessible mobile drawer + Skip link + AI Advisor trigger.
 */

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck } from 'lucide-react';
import { LoanlyLogo } from './LoanlyLogo';
import { useAppStore } from '../../store/appStore';

const PRIMARY_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/directory', label: 'Rates Directory' },
  { to: '/compare', label: 'Compare' },
  { to: '/xray', label: 'Loan X-Ray' },
  { to: '/calculators', label: 'Calculators' },
  { to: '/simulator', label: 'Life Simulator' },
  { to: '/health', label: 'Health & Negotiate' },
];

export function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { state, dispatch } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <header
      className="no-print"
      style={{
        position: 'sticky',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 60,
        background: 'var(--color-paper)',
        borderBottom: '1px solid var(--color-hairline)',
      }}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div
        style={{
          maxWidth: 1260,
          margin: '0 auto',
          padding: '0 20px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link
            to="/"
            aria-label="LOANLY Home"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
          >
            <LoanlyLogo size="sm" />
          </Link>
          <span
            className="hidden xl:inline-flex items-center gap-1"
            style={{
              fontFamily: 'IBM Plex Mono',
              fontSize: 10,
              color: 'var(--color-charcoal)',
              borderLeft: '1px solid var(--color-hairline)',
              paddingLeft: 10,
            }}
          >
            <ShieldCheck size={12} color="var(--color-teal)" aria-hidden="true" />
            RBI REPO 6.00% • DEC 2026
          </span>
        </div>

        {/* Desktop Nav */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {PRIMARY_LINKS.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                style={{
                  fontFamily: 'Public Sans, sans-serif',
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  color: active ? 'var(--color-teal)' : 'var(--color-ink)',
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  textDecoration: 'none',
                  borderBottom: active ? '2px solid var(--color-teal)' : '2px solid transparent',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="hidden sm:inline-flex btn-paper"
            style={{ minHeight: 34, padding: '4px 10px', fontSize: 11 }}
            onClick={() => dispatch({ type: 'SET_LANGUAGE', language: state.language === 'en' ? 'hi' : 'en' })}
            aria-label={`Switch advisor language to ${state.language === 'en' ? 'Hindi' : 'English'}`}
          >
            {state.language === 'en' ? 'EN / हिं' : 'हिं / EN'}
          </button>

          <Link
            to="/settings"
            className="hidden md:inline-flex btn-ghost"
            style={{ fontSize: 12, color: isActive('/settings') ? 'var(--color-teal)' : 'var(--color-charcoal)' }}
          >
            Settings
          </Link>

          <Link
            to="/admin"
            className="hidden md:inline-flex btn-ghost"
            style={{ fontSize: 12, color: isActive('/admin') ? 'var(--color-teal)' : 'var(--color-charcoal)' }}
          >
            Admin
          </Link>

          <button
            type="button"
            className="btn-signal"
            style={{ minHeight: 34, padding: '5px 12px', fontSize: 11 }}
            onClick={() => dispatch({ type: 'TOGGLE_AI_ADVISOR' })}
          >
            AI Advisor
          </button>

          <button
            type="button"
            className="hidden sm:inline-flex btn-ink"
            style={{ minHeight: 34, padding: '5px 12px', fontSize: 12 }}
            onClick={() => navigate('/analyze')}
          >
            Analyze Loan →
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            className="lg:hidden btn-paper"
            style={{ minHeight: 36, minWidth: 36, padding: '6px' }}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="lg:hidden"
          style={{
            background: 'var(--color-paper)',
            borderTop: '1px solid var(--color-hairline)',
            padding: '12px 20px 20px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
          }}
        >
          {[...PRIMARY_LINKS, { to: '/analyze', label: 'Guided Analysis' }, { to: '/settings', label: 'Settings & Privacy' }, { to: '/admin', label: 'Admin Console' }].map(
            (item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive(item.to) ? 'page' : undefined}
                style={{
                  padding: '10px 12px',
                  background: isActive(item.to) ? 'var(--color-teal-dim)' : 'var(--color-paper-dim)',
                  border: '1px solid var(--color-hairline)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontWeight: isActive(item.to) ? 600 : 500,
                  color: 'var(--color-ink)',
                  textDecoration: 'none',
                }}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>
      )}
    </header>
  );
}
