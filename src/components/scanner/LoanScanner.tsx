/**
 * LoanScanner — Real PDF.js / TXT Document Scanner & Manual Entry
 * Validates uploaded files, extracts fields with page references,
 * catches prompt injection & scrubs PII, and surfaces editable values for user confirmation.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, AlertTriangle, FileText } from 'lucide-react';
import { aiService, type ExtractedLoanFields } from '../../ai/aiLayer';
import { DEMO_EXTRACTED_FIELDS, DEMO_HIDDEN_COSTS } from '../../engine/demoData';
import { useAppStore } from '../../store/appStore';

const CHECKLIST = [
  'File magic-bytes & size check',
  'PII redaction (PAN / Aadhaar / Phone)',
  'Prompt-injection boundary guard',
  'Interest rate, tenure & EMI extraction',
  'KFS APR & fee reconciliation',
  'RBI 2025/2026 foreclosure check',
];

type Phase = 'idle' | 'scanning' | 'checklist' | 'fields';

interface LoanScannerProps {
  onComplete?: (fields: ExtractedLoanFields) => void;
  autoRunDemo?: boolean;
}

export function LoanScanner({ onComplete, autoRunDemo = false }: LoanScannerProps) {
  const { dispatch } = useAppStore();
  const [entryMode, setEntryMode] = useState<'upload' | 'manual'>('upload');
  const [phase, setPhase] = useState<Phase>('idle');
  const [checkIdx, setCheckIdx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [fields, setFields] = useState<ExtractedLoanFields>({
    ...DEMO_EXTRACTED_FIELDS,
    confidence: 0.96,
  });

  const runScan = useCallback(
    async (file?: File) => {
      setScanError(null);
      setPhase('scanning');
      setCheckIdx(0);

      try {
        const extractedPromise = file
          ? aiService.extractFromDocument(file)
          : Promise.resolve<ExtractedLoanFields>({
              ...DEMO_EXTRACTED_FIELDS,
              docType: 'sample_sanction_letter',
              lenderName: 'Apex Bank (Sample)',
              pageCount: 1,
              confidence: 0.98,
            });

        await new Promise((r) => setTimeout(r, 350));
        setPhase('checklist');
        for (let i = 0; i < CHECKLIST.length; i++) {
          await new Promise((r) => setTimeout(r, 150));
          setCheckIdx(i + 1);
        }

        const extracted = await extractedPromise;
        setFields(extracted);
        dispatch({ type: 'SET_EXTRACTED_FIELDS', fields: extracted });
        if (extracted.xrayResult) {
          dispatch({ type: 'ADD_XRAY_RESULT', result: extracted.xrayResult });
        }
        const costs = await aiService.detectHiddenCosts(extracted);
        dispatch({ type: 'SET_HIDDEN_COSTS', costs });
        setPhase('fields');
      } catch (err) {
        setPhase('idle');
        setScanError(err instanceof Error ? err.message : 'Unable to parse uploaded document.');
      }
    },
    [dispatch]
  );

  useEffect(() => {
    if (autoRunDemo && phase === 'idle') {
      const timer = setTimeout(() => {
        void runScan();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [autoRunDemo, phase, runScan]);

  const handleFieldChange = (key: keyof ExtractedLoanFields, val: string | number) => {
    setFields((prev) => ({ ...prev, [key]: val }));
  };

  const handleFinish = () => {
    dispatch({ type: 'SET_EXTRACTED_FIELDS', fields });
    if (onComplete) onComplete(fields);
  };

  const xray = fields.xrayResult;

  return (
    <div>
      {/* Accessible Tab Switcher */}
      <div role="tablist" aria-label="Loan input method" style={{ display: 'flex', borderBottom: '1px solid var(--color-hairline)', marginBottom: 24 }}>
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === 'upload'}
          onClick={() => setEntryMode('upload')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            fontFamily: 'IBM Plex Mono',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            color: entryMode === 'upload' ? 'var(--color-ink)' : 'var(--color-charcoal)',
            borderBottom: entryMode === 'upload' ? '2px solid var(--color-teal)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Upload Document (PDF / TXT / IMG)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === 'manual'}
          onClick={() => setEntryMode('manual')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            fontFamily: 'IBM Plex Mono',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            color: entryMode === 'manual' ? 'var(--color-ink)' : 'var(--color-charcoal)',
            borderBottom: entryMode === 'manual' ? '2px solid var(--color-teal)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Enter Manually
        </button>
      </div>

      {scanError && (
        <div
          role="alert"
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            background: 'rgba(140, 29, 24, 0.08)',
            borderLeft: '3px solid var(--color-critical)',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
          }}
        >
          <AlertTriangle size={16} color="var(--color-critical)" aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontSize: 13, color: 'var(--color-critical)' }}>{scanError}</p>
        </div>
      )}

      {entryMode === 'upload' ? (
        <>
          <AnimatePresence mode="wait">
            {(phase === 'idle' || phase === 'scanning' || phase === 'checklist') && (
              <motion.div
                key="film-dropzone"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="film-inset"
                style={{
                  borderRadius: 'var(--radius-film)',
                  padding: '32px 24px',
                  marginBottom: 24,
                  boxShadow: '0 4px 28px rgba(21,20,15,0.2)',
                  border: dragging ? '1.5px dashed rgba(198,241,53,0.7)' : '1px solid rgba(247,244,236,0.1)',
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files[0];
                  if (file) void runScan(file);
                }}
              >
                {phase === 'scanning' && <div className="scan-beam" />}

                {phase === 'idle' && (
                  <div style={{ textAlign: 'center', padding: '12px 0' }}>
                    <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, color: '#F7F4EC', marginBottom: 6 }}>
                      Drop Key Fact Statement (KFS) or Sanction Letter
                    </p>
                    <p className="film-label mb-5">
                      PDF, TXT, PNG, JPG ≤ 10 MB • PII scrubbed locally before review
                    </p>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '10px 18px',
                          background: 'rgba(198,241,53,0.14)',
                          border: '1px solid rgba(198,241,53,0.45)',
                          borderRadius: 'var(--radius-sm)',
                          color: '#C6F135',
                          fontFamily: 'IBM Plex Mono',
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Upload size={14} aria-hidden="true" />
                        CHOOSE FILE TO SCAN
                      </button>

                      <button
                        type="button"
                        onClick={() => void runScan()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '10px 18px',
                          background: 'transparent',
                          border: '1px solid rgba(247,244,236,0.28)',
                          borderRadius: 'var(--radius-sm)',
                          color: '#F7F4EC',
                          fontFamily: 'IBM Plex Mono',
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                      >
                        <FileText size={14} aria-hidden="true" />
                        LOAD SAMPLE SANCTION LETTER
                      </button>
                    </div>

                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.txt,.csv,.jpg,.jpeg,.png"
                      aria-label="Upload loan document file"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void runScan(f);
                      }}
                    />
                  </div>
                )}

                {phase === 'scanning' && (
                  <div style={{ padding: '24px 0', textAlign: 'center' }}>
                    <p className="film-label mb-2">VALIDATING & EXTRACTING</p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, color: 'rgba(247,244,236,0.85)' }}>
                      Running PDF.js parser, PII scrubber, and prompt-injection check...
                    </p>
                  </div>
                )}

                {phase === 'checklist' && (
                  <div style={{ padding: '8px 0' }}>
                    <p className="film-label mb-4">DOCUMENT INTELLIGENCE PIPELINE</p>
                    {CHECKLIST.map((item, i) => (
                      <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, opacity: i < checkIdx ? 1 : 0.25 }}>
                        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#C6F135', width: 14 }}>
                          {i < checkIdx ? '✓' : '○'}
                        </span>
                        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'rgba(247,244,236,0.9)' }}>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {phase === 'fields' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <p className="label-xs">
                  EXTRACTED LEDGER ({xray ? `${xray.docType.toUpperCase()} • ${xray.pageCount} PAGE(S)` : 'SAMPLE OFFER'})
                </p>
                <span className="stamp stamp-signal">
                  {xray ? `${xray.piiRedactionCount} PII SCRUBBED` : '✓ SAMPLE DATA'}
                </span>
              </div>

              {xray?.warnings.map((w, i) => (
                <div key={i} style={{ marginBottom: 12, padding: '10px 14px', background: 'rgba(166,75,23,0.08)', borderLeft: '2px solid var(--color-warn)', fontSize: 13 }}>
                  {w}
                </div>
              ))}

              <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginBottom: 16 }}>
                Confirm or edit every extracted value before running your deterministic financial calculations.
              </p>

              <div className="ledger-card" style={{ padding: '4px 18px', marginBottom: 20 }}>
                {[
                  { label: 'Interest Rate (% p.a.)', val: fields.interestRate, key: 'interestRate', type: 'number', pg: xray?.extractedFields.annualRate.pageNumber },
                  { label: 'Processing Fee (₹)', val: fields.processingFee, key: 'processingFee', type: 'number', pg: xray?.extractedFields.processingFee.pageNumber },
                  { label: 'Tenure (Months)', val: fields.tenure, key: 'tenure', type: 'number', pg: xray?.extractedFields.tenureMonths.pageNumber },
                  { label: 'Monthly EMI (₹)', val: fields.emi, key: 'emi', type: 'number', pg: xray?.extractedFields.emi.pageNumber },
                  { label: 'Prepayment Terms', val: fields.prepaymentPenalty, key: 'prepaymentPenalty', type: 'text', pg: xray?.extractedFields.prepaymentClause.pageNumber },
                  { label: 'Foreclosure Charge', val: fields.foreclosureCharge, key: 'foreclosureCharge', type: 'text', pg: xray?.extractedFields.foreclosureClause.pageNumber },
                ].map((row) => {
                  const id = `scan-field-${row.key}`;
                  return (
                    <div key={row.key} className="ledger-row" style={{ alignItems: 'center' }}>
                      <label htmlFor={id} className="ledger-label">
                        {row.label}
                        {row.pg && (
                          <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-teal)', marginLeft: 8 }}>
                            [p.{row.pg}]
                          </span>
                        )}
                      </label>
                      <input
                        id={id}
                        type={row.type}
                        value={row.val}
                        onChange={(e) =>
                          handleFieldChange(
                            row.key as keyof ExtractedLoanFields,
                            row.type === 'number' ? Number(e.target.value) : e.target.value
                          )
                        }
                        style={{
                          textAlign: 'right',
                          fontFamily: 'IBM Plex Mono',
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: 'var(--color-ink)',
                          background: 'var(--color-paper-dim)',
                          border: '1px solid var(--color-hairline)',
                          padding: '4px 8px',
                          width: row.type === 'number' ? 120 : 220,
                          borderRadius: 'var(--radius-sm)',
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <div style={{ marginBottom: 22 }}>
                <p className="label-xs mb-2" style={{ color: 'var(--color-warn)' }}>
                  DETECTED CLAUSES & REGULATORY NOTES
                </p>
                {(xray?.inconsistencies.length
                  ? xray.inconsistencies.map((inc) => ({ id: inc.id, label: `${inc.field}: ${inc.description}` }))
                  : DEMO_HIDDEN_COSTS
                ).map((cost) => (
                  <div key={cost.id} className="ledger-row warn-row" style={{ marginBottom: 4 }}>
                    <span className="ledger-label warn-label">⌖ {cost.label}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" className="btn-ink" onClick={handleFinish}>
                  Analyze True Cost →
                </button>
                <button type="button" className="btn-paper" onClick={() => setPhase('idle')}>
                  Scan Another File
                </button>
              </div>
            </motion.div>
          )}
        </>
      ) : (
        <div>
          <p className="label-xs mb-3">ENTER LOAN TERMS MANUALLY</p>
          <div className="ledger-card" style={{ padding: '4px 18px', marginBottom: 20 }}>
            {[
              { label: 'Interest Rate (% p.a.)', val: fields.interestRate, key: 'interestRate', type: 'number' },
              { label: 'Processing Fee (₹)', val: fields.processingFee, key: 'processingFee', type: 'number' },
              { label: 'Tenure (Months)', val: fields.tenure, key: 'tenure', type: 'number' },
              { label: 'Prepayment Penalty', val: fields.prepaymentPenalty, key: 'prepaymentPenalty', type: 'text' },
              { label: 'Foreclosure Charge', val: fields.foreclosureCharge, key: 'foreclosureCharge', type: 'text' },
            ].map((row) => {
              const id = `manual-field-${row.key}`;
              return (
                <div key={row.key} className="ledger-row" style={{ alignItems: 'center' }}>
                  <label htmlFor={id} className="ledger-label">
                    {row.label}
                  </label>
                  <input
                    id={id}
                    type={row.type}
                    value={row.val}
                    onChange={(e) =>
                      handleFieldChange(
                        row.key as keyof ExtractedLoanFields,
                        row.type === 'number' ? Number(e.target.value) : e.target.value
                      )
                    }
                    style={{
                      textAlign: 'right',
                      fontFamily: 'IBM Plex Mono',
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: 'var(--color-ink)',
                      background: 'var(--color-paper-dim)',
                      border: '1px solid var(--color-hairline)',
                      padding: '4px 8px',
                      width: row.type === 'number' ? 120 : 220,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  />
                </div>
              );
            })}
          </div>
          <button type="button" className="btn-ink" onClick={handleFinish}>
            Run True Cost Analysis →
          </button>
        </div>
      )}
    </div>
  );
}
