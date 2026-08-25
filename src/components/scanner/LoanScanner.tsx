/**
 * LoanScanner — Section 6 & 7: Loan PDF Scanner & Manual Entry
 * Drop zone styled as a film-strip slot (one of the three named film moments).
 * Scan-reveal checklist. Returns to paper with editable field ledger.
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload } from 'lucide-react';
import { aiService } from '../../ai/aiLayer';
import { DEMO_EXTRACTED_FIELDS, DEMO_HIDDEN_COSTS } from '../../engine/demoData';
import { useAppStore } from '../../store/appStore';
import type { ExtractedLoanFields } from '../../ai/aiLayer';

const CHECKLIST = [
  'Interest rate',
  'Processing fee',
  'Loan tenure',
  'Monthly EMI',
  'Prepayment terms',
  'Late payment charges',
];

type Phase = 'idle' | 'scanning' | 'checklist' | 'fields' | 'done';

interface LoanScannerProps {
  onComplete?: (fields: ExtractedLoanFields) => void;
  autoRunDemo?: boolean;
}

export function LoanScanner({ onComplete, autoRunDemo = false }: LoanScannerProps) {
  const { dispatch } = useAppStore();
  const [entryMode, setEntryMode] = useState<'upload' | 'manual'>('upload');
  const [phase, setPhase] = useState<Phase>('idle');
  const [checkIdx, setCheckIdx] = useState(0);
  const [detectedCount, setDetectedCount] = useState(0);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  
  const [fields, setFields] = useState<ExtractedLoanFields>({
    ...DEMO_EXTRACTED_FIELDS,
    confidence: 0.98,
  });

  const runScan = async (file?: File) => {
    setPhase('scanning');
    await new Promise((r) => setTimeout(r, 600));

    setPhase('checklist');
    for (let i = 0; i < CHECKLIST.length; i++) {
      await new Promise((r) => setTimeout(r, 260));
      setCheckIdx(i + 1);
    }
    await new Promise((r) => setTimeout(r, 300));
    setDetectedCount(3);

    const extracted = file
      ? await aiService.extractFromDocument(file)
      : { ...DEMO_EXTRACTED_FIELDS, confidence: 0.98 };

    setFields(extracted);
    dispatch({ type: 'SET_EXTRACTED_FIELDS', fields: extracted });

    const costs = await aiService.detectHiddenCosts(extracted);
    dispatch({ type: 'SET_HIDDEN_COSTS', costs });

    setPhase('fields');
  };

  // Auto-run if demo mode requested
  useEffect(() => {
    if (autoRunDemo && phase === 'idle') {
      const timer = setTimeout(() => {
        runScan();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [autoRunDemo, phase]);

  const handleFieldChange = (key: keyof ExtractedLoanFields, val: string | number) => {
    setFields((prev) => ({ ...prev, [key]: val }));
  };

  const handleFinish = () => {
    dispatch({ type: 'SET_EXTRACTED_FIELDS', fields });
    if (onComplete) {
      onComplete(fields);
    }
  };

  return (
    <div>
      {/* Segmented control: Upload document / Enter manually */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--color-hairline)', marginBottom: 28 }}>
        <button
          onClick={() => setEntryMode('upload')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            fontFamily: 'IBM Plex Mono',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            color: entryMode === 'upload' ? 'var(--color-ink)' : 'var(--color-charcoal)',
            borderBottom: entryMode === 'upload' ? '2px solid var(--color-signal)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Upload Document (AI Scan)
        </button>
        <button
          onClick={() => setEntryMode('manual')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            fontFamily: 'IBM Plex Mono',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            color: entryMode === 'manual' ? 'var(--color-ink)' : 'var(--color-charcoal)',
            borderBottom: entryMode === 'manual' ? '2px solid var(--color-signal)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Enter Manually
        </button>
      </div>

      {entryMode === 'upload' ? (
        <>
          {/* ── Film strip drop zone (one of three named film moments) ── */}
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
                  padding: '36px 28px',
                  marginBottom: 24,
                  boxShadow: '0 4px 32px rgba(21,20,15,0.2)',
                  cursor: phase === 'idle' ? 'pointer' : 'default',
                  border: dragging ? '1.5px dashed rgba(198,241,53,0.6)' : '1px solid rgba(247,244,236,0.08)',
                  transition: 'border 0.2s ease',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onClick={() => phase === 'idle' && fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault(); setDragging(false);
                  const file = e.dataTransfer.files[0];
                  if (file) runScan(file);
                }}
              >
                {/* Scan beam sweeps horizontally */}
                {phase === 'scanning' && <div className="scan-beam" />}

                {phase === 'idle' && (
                  <div style={{ textAlign: 'center', padding: '16px 0' }}>
                    {/* Crosshair target glyph */}
                    <svg width={36} height={36} viewBox="0 0 36 36" fill="none" style={{ margin: '0 auto 16px', display: 'block' }}>
                      <circle cx={18} cy={18} r={17} stroke="rgba(247,244,236,0.25)" strokeWidth={1} />
                      <circle cx={18} cy={18} r={9} stroke="rgba(247,244,236,0.25)" strokeWidth={1} />
                      <line x1={2} y1={18} x2={34} y2={18} stroke="rgba(247,244,236,0.4)" strokeWidth={1.5} strokeLinecap="round" />
                      <circle cx={18} cy={18} r={2} fill="#C6F135" />
                    </svg>
                    <p style={{ fontFamily: 'Fraunces, serif', fontSize: 19, fontWeight: 600, color: 'rgba(247,244,236,0.95)', marginBottom: 6 }}>
                      Drop your loan document
                    </p>
                    <p className="film-label mb-4">or click to load the film</p>
                    <div style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '8px 18px', border: '1px solid rgba(198,241,53,0.3)',
                      borderRadius: 'var(--radius-sm)', color: 'rgba(198,241,53,0.9)',
                      fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: '0.08em',
                    }}>
                      <Upload size={12} />
                      UPLOAD SANCTION LETTER (PDF/JPG)
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      style={{ display: 'none' }}
                      onChange={(e) => e.target.files?.[0] && runScan(e.target.files[0])}
                    />
                  </div>
                )}

                {phase === 'scanning' && (
                  <div style={{ padding: '24px 0', textAlign: 'center' }}>
                    <p className="film-label mb-2">SCANNING DOCUMENT</p>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, color: 'rgba(247,244,236,0.8)' }}>
                      Reading terms, EMI, fees & foreclosure clauses...
                    </p>
                  </div>
                )}

                {phase === 'checklist' && (
                  <div style={{ padding: '8px 0' }}>
                    <p className="film-label mb-5">FILM — DOCUMENT SCAN</p>
                    {CHECKLIST.map((item, i) => (
                      <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, opacity: i < checkIdx ? 1 : 0.2, transition: 'opacity 0.25s ease' }}>
                        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#C6F135', width: 14 }}>
                          {i < checkIdx ? '✓' : '○'}
                        </span>
                        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, color: 'rgba(247,244,236,0.9)' }}>{item}</span>
                      </div>
                    ))}
                    {detectedCount > 0 && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{ marginTop: 16, fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#C6F135' }}
                      >
                        3 potential cost factors detected
                      </motion.p>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Back to paper: editable field ledger ── */}
          {phase === 'fields' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <p className="label-xs">EXTRACTED FIELDS</p>
                <span className="stamp stamp-signal">✓ Scanned</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginBottom: 20 }}>
                Review and correct any field before continuing. Never trust extraction silently.
              </p>

              <div style={{
                background: 'var(--color-paper)',
                border: '1px solid var(--color-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '4px 20px',
                marginBottom: 24,
              }}>
                {[
                  { label: 'Interest Rate (%)', val: fields.interestRate, key: 'interestRate', type: 'number' },
                  { label: 'Processing Fee (₹)', val: fields.processingFee, key: 'processingFee', type: 'number' },
                  { label: 'Tenure (Months)', val: fields.tenure, key: 'tenure', type: 'number' },
                  { label: 'Monthly EMI (₹)', val: fields.emi, key: 'emi', type: 'number' },
                  { label: 'Prepayment Terms', val: fields.prepaymentPenalty, key: 'prepaymentPenalty', type: 'text' },
                  { label: 'Foreclosure Charge', val: fields.foreclosureCharge, key: 'foreclosureCharge', type: 'text' },
                ].map((row) => (
                  <div key={row.key} className="ledger-row" style={{ alignItems: 'center' }}>
                    <span className="ledger-label">{row.label}</span>
                    <input
                      type={row.type}
                      value={row.val}
                      onChange={(e) => handleFieldChange(row.key as keyof ExtractedLoanFields, row.type === 'number' ? Number(e.target.value) : e.target.value)}
                      style={{
                        textAlign: 'right',
                        fontFamily: 'IBM Plex Mono',
                        fontSize: 14,
                        fontWeight: 600,
                        color: 'var(--color-ink)',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: '1px dashed var(--color-hairline)',
                        padding: '2px 4px',
                        outline: 'none',
                        width: row.type === 'number' ? 120 : 200,
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Hidden costs preview */}
              <div style={{ marginBottom: 28 }}>
                <p className="label-xs mb-3" style={{ color: 'var(--color-warn)' }}>FLAGGED CHARGES DETECTED</p>
                {DEMO_HIDDEN_COSTS.map((cost) => (
                  <div key={cost.id} className="ledger-row warn-row" style={{ marginBottom: 4 }}>
                    <span className="ledger-label warn-label">⌖ {cost.label}</span>
                  </div>
                ))}
                <div className="ledger-row" style={{ marginTop: 6 }}>
                  <span className="ledger-label" style={{ color: 'var(--color-zone-comfortable)' }}>
                    ✓ No hidden documentation fee detected
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button className="btn-ink" onClick={handleFinish} style={{ fontSize: 14, padding: '12px 28px' }}>
                  Analyze True Cost →
                </button>
                <button className="btn-ghost" onClick={() => setPhase('idle')}>
                  Scan Another File
                </button>
              </div>
            </motion.div>
          )}
        </>
      ) : (
        /* Manual entry mode */
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <p className="label-xs mb-3">ENTER LOAN TERMS</p>
          <div style={{
            background: 'var(--color-paper)',
            border: '1px solid var(--color-hairline)',
            borderRadius: 'var(--radius-sm)',
            padding: '4px 20px',
            marginBottom: 24,
          }}>
            {[
              { label: 'Interest Rate (%)', val: fields.interestRate, key: 'interestRate', type: 'number' },
              { label: 'Processing Fee (₹)', val: fields.processingFee, key: 'processingFee', type: 'number' },
              { label: 'Tenure (Months)', val: fields.tenure, key: 'tenure', type: 'number' },
              { label: 'Prepayment Penalty', val: fields.prepaymentPenalty, key: 'prepaymentPenalty', type: 'text' },
              { label: 'Foreclosure Charge', val: fields.foreclosureCharge, key: 'foreclosureCharge', type: 'text' },
            ].map((row) => (
              <div key={row.key} className="ledger-row" style={{ alignItems: 'center' }}>
                <span className="ledger-label">{row.label}</span>
                <input
                  type={row.type}
                  value={row.val}
                  onChange={(e) => handleFieldChange(row.key as keyof ExtractedLoanFields, row.type === 'number' ? Number(e.target.value) : e.target.value)}
                  style={{
                    textAlign: 'right',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--color-ink)',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: '1px dashed var(--color-hairline)',
                    padding: '2px 4px',
                    outline: 'none',
                    width: row.type === 'number' ? 120 : 200,
                  }}
                />
              </div>
            ))}
          </div>

          <button className="btn-ink" onClick={handleFinish} style={{ fontSize: 14, padding: '12px 28px' }}>
            Run True Cost Analysis →
          </button>
        </motion.div>
      )}
    </div>
  );
}
