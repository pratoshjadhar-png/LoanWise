/**
 * LoanXRayPage — Section 3: Loan X-Ray
 * Document parsing and truth-checking workspace.
 * Features: PDF.js extraction, clause highlighting, KFS reconciliation,
 * and Truth Report generation.
 */

import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { analyzeLoanDocument } from '../ai/documentPipeline';
import { formatINR } from '../engine/financialEngine';
import type { DocumentXRayResult } from '../ai/documentPipeline';

export function LoanXRayPage() {
  const { dispatch } = useAppStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentResult, setCurrentResult] = useState<DocumentXRayResult | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    try {
      const result = await analyzeLoanDocument(file);
      setCurrentResult(result);
      dispatch({ type: 'ADD_XRAY_RESULT', result });
    } catch {
      alert('Analysis failed. Please try a standard KFS PDF.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDemo = async () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      const demoResult: DocumentXRayResult = {
        source: 'sample',
        docId: `XRAY-DEMO-${Date.now()}`,
        fileName: 'Apex_Bank_Sanction_KFS.pdf',
        fileSizeBytes: 1024 * 450,
        docType: 'sanction_letter',
        docTypeConfidence: 0.98,
        pageCount: 4,
        piiRedactionCount: 12,
        pages: [],
        extractedFields: {
          principal: { value: 500000, pageNumber: 1, confidence: 'H' },
          annualRate: { value: 10.5, pageNumber: 1, confidence: 'H' },
          tenureMonths: { value: 36, pageNumber: 1, confidence: 'H' },
          emi: { value: 16251, pageNumber: 1, confidence: 'H' },
          processingFee: { value: 5000, pageNumber: 1, confidence: 'H' },
          gst: { value: 900, pageNumber: 1, confidence: 'H' },
          rateType: { value: 'floating', pageNumber: 1, confidence: 'H' },
          lenderName: { value: 'Apex Bank', pageNumber: 1, confidence: 'H' },
          insurancePremium: { value: 0, pageNumber: 1, confidence: 'H' },
          disclosedAprPct: { value: 11.45, pageNumber: 1, confidence: 'H' },
          benchmark: { value: 'EBLR', pageNumber: 1, confidence: 'H' },
          foreclosureClause: { value: '0% foreclosure', pageNumber: 2, confidence: 'H' },
          prepaymentClause: { value: '0% prepayment', pageNumber: 2, confidence: 'H' },
          penalChargeClause: { value: 'None', pageNumber: 2, confidence: 'H' },
          sanctionDate: { value: '2026-12-01', pageNumber: 1, confidence: 'H' }
        },
        computedMetrics: {
          computedEffectiveAprPct: 11.45,
          computedNominalAprPct: 10.5,
          computedEmi: 16251,
          netDisbursed: 494100
        },
        clauses: [
          {
            id: 'c1',
            clauseNumber: 'CL-1',
            title: 'Repayment Schedule',
            snippet: 'Repayable in 36 monthly installments...',
            plainExplanation: 'Standard repayment terms',
            ruleCitation: 'RBI Guidelines 2025',
            riskLevel: 'low',
            pageNumber: 1
          },
          {
            id: 'c2',
            clauseNumber: 'CL-2',
            title: 'Foreclosure Policy',
            snippet: '0% foreclosure charges applicable as per RBI guidelines for floating rate loans.',
            plainExplanation: 'Complies with zero-foreclosure rule.',
            ruleCitation: 'RBI Prepayment Norms 2025',
            riskLevel: 'low',
            pageNumber: 2
          }
        ],
        inconsistencies: [],
        warnings: [
          'Interest rate verified before Dec 2026 hike. Bank may have updated benchmark.'
        ],
        extractionEngine: 'sample_data',
        requiresUserConfirmation: false
      };
      setCurrentResult(demoResult);
      dispatch({ type: 'ADD_XRAY_RESULT', result: demoResult });
      setIsAnalyzing(false);
    }, 1500);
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
            Upload your Key Fact Statement (KFS) or Sanction Letter. We redact PII locally and truth-test the lender's math.
          </p>
        </header>

        {!currentResult ? (
          <div style={{ 
            border: '2px dashed var(--color-hairline)', 
            borderRadius: 'var(--radius-md)', 
            padding: '80px 40px', 
            textAlign: 'center',
            background: 'var(--color-paper-dim)'
          }}>
            <input 
              type="file" 
              accept=".pdf" 
              onChange={handleFileUpload} 
              style={{ display: 'none' }} 
              id="xray-upload"
              disabled={isAnalyzing}
            />
            <label 
              htmlFor="xray-upload" 
              style={{ 
                display: 'inline-block', 
                padding: '16px 32px', 
                background: 'var(--color-ink)', 
                color: 'var(--color-paper)', 
                borderRadius: 'var(--radius-sm)',
                fontFamily: 'IBM Plex Mono',
                fontWeight: 600,
                cursor: isAnalyzing ? 'wait' : 'pointer',
                opacity: isAnalyzing ? 0.7 : 1
              }}
            >
              {isAnalyzing ? 'Analyzing Document...' : 'Upload PDF (Redacted Locally)'}
            </label>
            <p style={{ marginTop: 20, fontSize: 13, color: 'var(--color-charcoal)' }}>
              Supports KFS, Sanction Letters, and Loan Agreements. <br/>
              No data leaves your device unless you opt-in to cloud analysis.
            </p>
            <button 
              onClick={handleDemo}
              disabled={isAnalyzing}
              style={{ marginTop: 40, background: 'none', border: 'none', color: 'var(--color-ink)', textDecoration: 'underline', cursor: 'pointer', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
            >
              Try with demo document
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: 32 }}>
            <section>
              <div style={{ background: 'white', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: 32, marginBottom: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                  <div>
                    <h2 style={{ fontSize: 20, fontWeight: 700 }}>Extraction Summary</h2>
                    <p style={{ fontSize: 12, color: 'var(--color-charcoal)' }}>File: {currentResult.fileName} • {currentResult.pageCount} Pages</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 10, padding: '4px 8px', background: '#E0E0E0', borderRadius: 4, fontFamily: 'IBM Plex Mono' }}>{currentResult.extractionEngine}</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 32 }}>
                  <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 12 }}>
                    <p className="label-xs">PRINCIPAL</p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{formatINR(currentResult.extractedFields.principal.value || 0)}</p>
                  </div>
                  <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 12 }}>
                    <p className="label-xs">EMI (EXTRACTED)</p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{formatINR(currentResult.extractedFields.emi.value || 0)}</p>
                  </div>
                  <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 12 }}>
                    <p className="label-xs">ANNUAL RATE</p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600 }}>{currentResult.extractedFields.annualRate.value}%</p>
                  </div>
                </div>

                <div style={{ background: '#FFF8E1', padding: 20, borderRadius: 'var(--radius-sm)', border: '1px solid #FFECB3' }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: '#FF8F00' }}>Reconciliation Check</h3>
                  <div style={{ display: 'flex', gap: 24 }}>
                    <div>
                      <p className="label-xs">EFFECTIVE APR</p>
                      <p style={{ fontSize: 24, fontWeight: 800 }}>{(currentResult.computedMetrics.computedEffectiveAprPct || 0).toFixed(2)}%</p>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background: 'white', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: 32 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 20 }}>Critical Clause Highlights</h3>
                {currentResult.clauses.map(c => (
                  <div key={c.id} style={{ marginBottom: 16, padding: 16, borderLeft: `4px solid ${c.riskLevel === 'high' ? 'var(--color-warn)' : '#81C784'}`, background: 'var(--color-paper-dim)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em' }}>{c.clauseNumber} • PAGE {c.pageNumber}</span>
                      <span style={{ fontSize: 10, padding: '2px 6px', background: 'white', borderRadius: 4 }}>Risk: {c.riskLevel}</span>
                    </div>
                    <p style={{ fontSize: 13, margin: 0, fontStyle: 'italic' }}>"{c.snippet}"</p>
                  </div>
                ))}
              </div>
            </section>

            <aside>
              <div style={{ background: 'var(--color-ink)', color: 'var(--color-paper)', padding: 24, borderRadius: 'var(--radius-sm)', position: 'sticky', top: 100 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Truth Report</h3>
                <div style={{ marginBottom: 20 }}>
                  <p style={{ fontSize: 11, opacity: 0.7 }}>STATUS</p>
                  <p style={{ fontSize: 13, fontWeight: 600 }}>Ready to Download</p>
                </div>
                <div style={{ marginBottom: 20 }}>
                  <p style={{ fontSize: 11, opacity: 0.7 }}>WARNINGS FOUND</p>
                  <p style={{ fontSize: 13, fontWeight: 600 }}>{currentResult.warnings.length} Active Alerts</p>
                </div>
                <button 
                  onClick={() => window.print()}
                  style={{ width: '100%', padding: '12px', background: 'white', color: 'var(--color-ink)', border: 'none', borderRadius: 4, fontFamily: 'IBM Plex Mono', fontWeight: 700, cursor: 'pointer' }}
                >
                  Export Truth Report
                </button>
                <button 
                  onClick={() => setCurrentResult(null)}
                  style={{ width: '100%', marginTop: 12, padding: '10px', background: 'transparent', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 4, fontFamily: 'IBM Plex Mono', fontSize: 11, cursor: 'pointer' }}
                >
                  Start New Scan
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

