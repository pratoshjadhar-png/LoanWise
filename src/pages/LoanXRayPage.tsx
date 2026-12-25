import { useRef, useState } from 'react';
import { useAppStore } from '../store/appStore';
import { analyzeLoanDocument } from '../ai/documentPipeline';
import { createDemoXRayResult } from '../ai/demoXRayResult';
import { formatINR } from '../engine/financialEngine';
import type { DocumentXRayResult } from '../ai/documentPipeline';

type LoanXRayReportProps = {
  result: DocumentXRayResult;
  onStartNewScan: () => void;
};

function displayMoney(value: number | null, missing: string): string {
  return value === null || !Number.isFinite(value) ? missing : formatINR(value);
}

function displayPercentage(value: number | null, missing: string): string {
  return value === null || !Number.isFinite(value) ? missing : `${value.toFixed(2)}%`;
}

export function LoanXRayReport({ result, onStartNewScan }: LoanXRayReportProps) {
  const isSample = result.source === 'sample';
  const sourceLabel = isSample ? 'FICTIONAL SAMPLE' : 'UPLOADED DOCUMENT';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        gap: 32,
        alignItems: 'start',
      }}
    >
      <section>
        <div style={{ background: 'white', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: 'clamp(20px, 4vw, 32px)', marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Extraction Summary</h2>
              <p style={{ fontSize: 12, color: 'var(--color-charcoal)', overflowWrap: 'anywhere' }}>
                File: {result.fileName} • {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'}
              </p>
            </div>
            <span style={{ fontSize: 10, padding: '6px 9px', background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 4, fontFamily: 'IBM Plex Mono' }}>
              {result.extractionEngine === 'sample_data' ? 'SAMPLE DATA' : result.extractionEngine}
            </span>
          </div>

          <div
            role="note"
            style={{ marginBottom: 24, padding: 16, borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-hairline)', background: 'var(--color-paper-dim)' }}
          >
            <p className="label-xs" style={{ margin: 0 }}>{sourceLabel}</p>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--color-charcoal)' }}>
              {isSample
                ? 'Illustration only — NOT A LENDER OFFER. These figures are fictional and do not describe a real offer.'
                : 'Values below are extracted from your uploaded document where found; calculated figures are shown separately.'}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 20, marginBottom: 32 }}>
            <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 12 }}>
              <p className="label-xs">{isSample ? 'PRINCIPAL (SAMPLE INPUT)' : 'PRINCIPAL (EXTRACTED)'}</p>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{displayMoney(result.extractedFields.principal.value, 'Not found')}</p>
            </div>
            <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 12 }}>
              <p className="label-xs">{isSample ? 'SAMPLE EMI (ENGINE-CALCULATED)' : 'EMI (EXTRACTED)'}</p>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{displayMoney(result.extractedFields.emi.value, 'Not found')}</p>
            </div>
            <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 12 }}>
              <p className="label-xs">{isSample ? 'ANNUAL RATE (SAMPLE INPUT)' : 'ANNUAL RATE (EXTRACTED)'}</p>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{displayPercentage(result.extractedFields.annualRate.value, 'Not found')}</p>
            </div>
          </div>

          <div style={{ background: '#FFF8E1', padding: 'clamp(16px, 3vw, 20px)', borderRadius: 'var(--radius-sm)', border: '1px solid #FFECB3' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: '#FF8F00' }}>Reconciliation Check</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 16 }}>
              <div>
                <p className="label-xs">{isSample ? 'APR shown in sample' : 'APR disclosed in document'}</p>
                <p style={{ fontSize: 20, fontWeight: 800 }}>{displayPercentage(result.extractedFields.disclosedAprPct.value, 'Not found')}</p>
              </div>
              <div>
                <p className="label-xs">Calculated effective APR</p>
                <p style={{ fontSize: 20, fontWeight: 800 }}>{displayPercentage(result.computedMetrics.computedEffectiveAprPct, 'Not calculated')}</p>
              </div>
              <div>
                <p className="label-xs">Calculated nominal APR</p>
                <p style={{ fontSize: 20, fontWeight: 800 }}>{displayPercentage(result.computedMetrics.computedNominalAprPct, 'Not calculated')}</p>
              </div>
              <div>
                <p className="label-xs">Calculated net disbursal</p>
                <p style={{ fontSize: 18, fontWeight: 700 }}>{displayMoney(result.computedMetrics.netDisbursed, 'Not calculated')}</p>
              </div>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <section aria-label="Review notes" style={{ marginTop: 24 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Review notes</h3>
              <ul style={{ margin: 0, paddingInlineStart: 20, color: 'var(--color-charcoal)' }}>
                {result.warnings.map((warning, index) => <li key={`${result.docId}-warning-${index}`} style={{ marginBottom: 6 }}>{warning}</li>)}
              </ul>
            </section>
          )}
        </div>

        <div style={{ background: 'white', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: 'clamp(20px, 4vw, 32px)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 20 }}>Critical Clause Highlights</h3>
          {result.clauses.length === 0 ? (
            <p style={{ color: 'var(--color-charcoal)' }}>No clauses were extracted from this document.</p>
          ) : result.clauses.map((clause) => (
            <div key={clause.id} style={{ marginBottom: 16, padding: 16, borderLeft: `4px solid ${clause.riskLevel === 'high' ? 'var(--color-warn)' : '#81C784'}`, background: 'var(--color-paper-dim)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em' }}>{clause.clauseNumber} • PAGE {clause.pageNumber}</span>
                <span style={{ fontSize: 10, padding: '2px 6px', background: 'white', borderRadius: 4 }}>Risk: {clause.riskLevel}</span>
              </div>
              <p style={{ fontSize: 13, margin: 0, fontStyle: 'italic', overflowWrap: 'anywhere' }}>“{clause.snippet}”</p>
            </div>
          ))}
        </div>
      </section>

      <aside>
        <div style={{ background: 'var(--color-ink)', color: 'var(--color-paper)', padding: 24, borderRadius: 'var(--radius-sm)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Truth Report</h3>
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 11, opacity: 0.7 }}>STATUS</p>
            <p style={{ fontSize: 13, fontWeight: 600 }}>Ready to review</p>
          </div>
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 11, opacity: 0.7 }}>REVIEW NOTES</p>
            <p style={{ fontSize: 13, fontWeight: 600 }}>{result.warnings.length} {result.warnings.length === 1 ? 'note' : 'notes'}</p>
          </div>
          {result.requiresUserConfirmation && (
            <p style={{ fontSize: 12, lineHeight: 1.5 }}>Review extracted values against your original document before relying on this report.</p>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            style={{ width: '100%', padding: 12, background: 'white', color: 'var(--color-ink)', border: 'none', borderRadius: 4, fontFamily: 'IBM Plex Mono', fontWeight: 700, cursor: 'pointer' }}
          >
            Export Truth Report
          </button>
          <button
            type="button"
            onClick={onStartNewScan}
            style={{ width: '100%', marginTop: 12, padding: 10, background: 'transparent', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 4, fontFamily: 'IBM Plex Mono', fontSize: 11, cursor: 'pointer' }}
          >
            Start New Scan
          </button>
        </div>
      </aside>
    </div>
  );
}

export function LoanXRayPage() {
  const { dispatch } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<DocumentXRayResult | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsAnalyzing(true);
    try {
      const result = await analyzeLoanDocument(file);
      setCurrentResult(result);
      dispatch({ type: 'ADD_XRAY_RESULT', result });
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : 'We could not analyze this file. Choose a supported document and try again.',
      );
    } finally {
      input.value = '';
      setIsAnalyzing(false);
    }
  };

  const handleDemo = () => {
    const demoResult = createDemoXRayResult();
    setUploadError(null);
    setCurrentResult(demoResult);
    dispatch({ type: 'ADD_XRAY_RESULT', result: demoResult });
  };

  const handleStartNewScan = () => {
    setCurrentResult(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <main id="main-content" style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '0 24px' }}>
        <header style={{ marginBottom: 40 }}>
          <p className="label-xs">SECURE ANALYTICS</p>
          <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Loan X-Ray
          </h1>
          <p style={{ fontSize: 16, color: 'var(--color-charcoal)', marginTop: 8, maxWidth: 600 }}>
            Upload a Key Fact Statement, sanction letter, or loan agreement. Extracted values are shown separately from LOANLY calculations.
          </p>
        </header>

        {!currentResult ? (
          <section
            aria-labelledby="xray-upload-heading"
            style={{
              border: '2px dashed var(--color-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: 'clamp(32px, 8vw, 80px) clamp(16px, 5vw, 40px)',
              textAlign: 'center',
              background: 'var(--color-paper-dim)',
            }}
          >
            <h2 id="xray-upload-heading" style={{ fontFamily: 'Fraunces, serif', fontSize: 24, marginBottom: 16 }}>Inspect an existing offer</h2>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.md"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="xray-upload"
              aria-hidden="true"
              tabIndex={-1}
              disabled={isAnalyzing}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isAnalyzing}
              aria-describedby="xray-upload-help"
              style={{
                display: 'inline-block',
                padding: '16px 32px',
                background: 'var(--color-ink)',
                color: 'var(--color-paper)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontFamily: 'IBM Plex Mono',
                fontWeight: 600,
                cursor: isAnalyzing ? 'wait' : 'pointer',
                opacity: isAnalyzing ? 0.7 : 1,
              }}
            >
              {isAnalyzing ? 'Analyzing Document...' : 'Choose a loan document'}
            </button>
            <p id="xray-upload-help" style={{ marginTop: 20, fontSize: 13, color: 'var(--color-charcoal)' }}>
              Supports PDF, PNG, JPG, TXT, CSV, and Markdown files. Text extraction is local; image OCR is unavailable, so image fields may remain blank.
              <br />No values are guessed when they are missing from the document.
            </p>
            {uploadError && (
              <p id="xray-upload-error" role="alert" style={{ margin: '20px auto 0', maxWidth: 620, padding: 14, border: '1px solid var(--color-warn)', borderRadius: 'var(--radius-sm)', color: 'var(--color-ink)', background: 'var(--color-paper)', textAlign: 'left' }}>
                {uploadError}
              </p>
            )}
            <p aria-live="polite" style={{ minHeight: 20, margin: '12px 0 0', fontSize: 13, color: 'var(--color-charcoal)' }}>
              {isAnalyzing ? 'Analyzing document…' : ''}
            </p>
            <button
              type="button"
              onClick={handleDemo}
              disabled={isAnalyzing}
              style={{ marginTop: 28, padding: 10, background: 'none', border: 'none', color: 'var(--color-ink)', textDecoration: 'underline', cursor: 'pointer', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
            >
              Try with demo document
            </button>
          </section>
        ) : (
          <LoanXRayReport result={currentResult} onStartNewScan={handleStartNewScan} />
        )}
      </div>
    </main>
  );
}
