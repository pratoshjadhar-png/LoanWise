/**
 * EmptyState & ErrorState — Section 24: Considered Ledger-styled states.
 * Not bare browser alerts. Warm paper, hairline rules, crosshair mark, mono labels.
 */

import { LoanlyMark } from './LoanlyLogo';

interface LedgerStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'empty' | 'error' | 'warning';
}

export function LedgerState({
  title,
  description,
  actionLabel,
  onAction,
  variant = 'empty',
}: LedgerStateProps) {
  const isError = variant === 'error';
  const isWarning = variant === 'warning';

  return (
    <div style={{
      background: 'var(--color-paper)',
      border: `1px solid ${isError ? 'var(--color-critical)' : isWarning ? 'var(--color-warn)' : 'var(--color-hairline)'}`,
      borderRadius: 'var(--radius-sm)',
      padding: '36px 28px',
      maxWidth: 520,
      margin: '0 auto',
      textAlign: 'center',
    }}>
      {/* Icon mark */}
      <div style={{ display: 'inline-flex', marginBottom: 16 }}>
        <LoanlyMark size={28} />
      </div>

      <p className="label-xs mb-2" style={{
        color: isError ? 'var(--color-critical)' : isWarning ? 'var(--color-warn)' : 'var(--color-charcoal)'
      }}>
        {isError ? 'DIAGNOSTIC ERROR' : isWarning ? 'ATTENTION REQUIRED' : 'NO DATA RECORDED'}
      </p>

      <h3 style={{
        fontFamily: 'Fraunces, serif',
        fontSize: 22,
        fontWeight: 600,
        color: 'var(--color-ink)',
        marginBottom: 10,
        lineHeight: 1.3,
      }}>
        {title}
      </h3>

      <p style={{
        fontSize: 13,
        color: 'var(--color-charcoal)',
        lineHeight: 1.7,
        marginBottom: actionLabel ? 24 : 0,
      }}>
        {description}
      </p>

      {actionLabel && onAction && (
        <button className="btn-ink" onClick={onAction} style={{ fontSize: 13, padding: '10px 20px' }}>
          {actionLabel}
        </button>
      )}

      <div style={{
        marginTop: 24,
        paddingTop: 12,
        borderTop: '1px solid var(--color-hairline)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>
          REF: DIAG-STATE-01
        </span>
        <span className="stamp" style={{ fontSize: 9 }}>
          LEDGER LOG
        </span>
      </div>
    </div>
  );
}
