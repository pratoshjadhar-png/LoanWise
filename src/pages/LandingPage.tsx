/**
 * LandingPage — Radiograph & Ledger design.
 * Hero with live LoanLoupe → Problem → What LOANLY Sees → 8 Distinct Features → Footer
 */

import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { LoanlyLogo } from '../components/ui/LoanlyLogo';
import { LoanLoupe } from '../components/loupe/LoanLoupe';
import { MonoNumber } from '../components/ui/MonoNumber';
import { calculateLoanBreakdown, calculateEMI } from '../engine/financialEngine';
import { DEMO_LENDERS } from '../engine/demoData';

// Pre-computed for demo consistency
const LOAN_A_INPUT = DEMO_LENDERS[0].input;
const LOAN_B_INPUT = DEMO_LENDERS[1].input;
const BREAKDOWN_A = calculateLoanBreakdown(LOAN_A_INPUT);
const BREAKDOWN_B = calculateLoanBreakdown(LOAN_B_INPUT);

// ─── Process Ledger ───────────────────────────────────────────────────────────

const PROCESS_STEPS = [
  { n: '01', label: 'YOUR FINANCES', desc: 'Income, expenses, existing EMIs, savings, and employment type.' },
  { n: '02', label: 'LOAN OFFER', desc: 'Interest rate, tenure, processing fee, GST, and any hidden charges.' },
  { n: '03', label: 'DOCUMENT', desc: 'Upload the sanction letter or loan agreement — or enter fields manually.' },
  { n: '04', label: 'AI EXTRACTION', desc: 'Every term is read, validated, and surfaced for your review.' },
  { n: '05', label: 'TRUE COST', desc: 'Principal + interest + every fee = what you will actually repay.' },
  { n: '06', label: 'AFFORDABILITY', desc: 'Your disposable income vs your total obligations, scored honestly.' },
  { n: '07', label: 'SCENARIO SIMULATION', desc: 'Change tenure, rate, or prepayment — every number updates live.' },
  { n: '08', label: 'RECOMMENDATION', desc: 'A plain-language verdict. Ours, based on your numbers.' },
];

function ProcessLedger() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <section id="how-it-works" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper)' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          WHAT LOANWISE SEES
        </motion.p>
        <motion.h2
          style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600, marginBottom: 48, lineHeight: 1.2 }}
          initial={{ opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          The method, not the magic.
        </motion.h2>

        <div>
          {PROCESS_STEPS.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 8 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.15 + i * 0.05, duration: 0.4 }}
              style={{
                borderBottom: '1px solid var(--color-hairline)',
                padding: '16px 0',
                cursor: 'pointer',
              }}
              onClick={() => setExpanded(expanded === step.n ? null : step.n)}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                    {step.n}
                  </span>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, letterSpacing: '0.04em', color: 'var(--color-ink)' }}>
                    {step.label}
                  </span>
                </div>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                  {expanded === step.n ? '−' : '+'}
                </span>
              </div>
              <AnimatePresence>
                {expanded === step.n && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 8, paddingLeft: 32, lineHeight: 1.6 }}
                  >
                    {step.desc}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Problem Section ──────────────────────────────────────────────────────────

function ProblemSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (isInView && !revealed) {
      const timer = setTimeout(() => setRevealed(true), 600);
      return () => clearTimeout(timer);
    }
  }, [isInView, revealed]);

  const diffCost = BREAKDOWN_B.trueCost - BREAKDOWN_A.trueCost;
  const diffEMI = BREAKDOWN_A.emi - BREAKDOWN_B.emi;

  return (
    <section style={{ padding: '100px 0', background: 'var(--color-paper-dim)', borderTop: '1px solid var(--color-hairline)' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          THE PROBLEM
        </motion.p>
        <motion.h2
          ref={ref}
          style={{
            fontFamily: 'Fraunces, serif',
            fontSize: 'clamp(28px, 4.5vw, 46px)',
            fontWeight: 600,
            lineHeight: 1.15,
            marginBottom: 48,
            maxWidth: 620,
            color: 'var(--color-ink)',
          }}
          initial={{ opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          A lower EMI doesn't always mean a cheaper loan.
        </motion.h2>

        {/* Two ledger panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-9">
          {[
            { name: 'Loan A — Apex Bank', loan: BREAKDOWN_A, rate: LOAN_A_INPUT.annualRate },
            { name: 'Loan B — Nova Finance', loan: BREAKDOWN_B, rate: LOAN_B_INPUT.annualRate },
          ].map((item, i) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 12 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.15 + i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: 'var(--color-paper)',
                border: '1px solid var(--color-hairline)',
                padding: '24px 28px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
                <span className="label-xs">{item.name}</span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                  {item.rate}% p.a.
                </span>
              </div>

              <div style={{ marginBottom: 20 }}>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginBottom: 2 }}>MONTHLY PAYMENT</p>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 32, fontWeight: 600, color: 'var(--color-ink)' }}>
                  ₹{item.loan.emi.toLocaleString('en-IN')}<span style={{ fontSize: 13, fontWeight: 400 }}>/mo</span>
                </p>
              </div>

              {/* Scan-revealed true cost */}
              {revealed ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 14 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>TOTAL REPAYMENT</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>
                      ₹{item.loan.totalRepayment.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>TOTAL INTEREST</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-warn)' }}>
                      +₹{item.loan.totalInterest.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--color-hairline)' }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-ink)' }}>TRUE COST</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>
                      ₹{item.loan.trueCost.toLocaleString('en-IN')}
                    </span>
                  </div>
                </motion.div>
              ) : (
                <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 14 }}>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                    Scanning true cost...
                  </span>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Callout */}
        {revealed && (
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{
              borderLeft: '3px solid var(--color-signal)',
              paddingLeft: 20,
              background: 'rgba(198,241,53,0.06)',
              padding: '16px 20px',
            }}
          >
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(18px, 2.5vw, 26px)', fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.3 }}>
              ₹{Math.abs(diffCost).toLocaleString('en-IN')} extra — just to save ₹{Math.abs(diffEMI).toLocaleString('en-IN')} a month.
            </p>
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 6 }}>
              Loan B has a lower EMI. Loan A has a lower total cost. LoanWise shows you both sides.
            </p>
          </motion.div>
        )}
      </div>
    </section>
  );
}

// ─── Features Section (8 Distinct Layouts) ───────────────────────────────────

function FeaturesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  
  // Interactive state for mini simulator feature (05)
  const [miniTenure, setMiniTenure] = useState(36);
  const miniEMI = calculateEMI(500000, 10.5, miniTenure);
  const miniTotalInterest = (miniEMI * miniTenure) - 500000;

  // Interactive state for hidden costs feature (03)
  const [flaggedExpanded, setFlaggedExpanded] = useState<number | null>(0);

  return (
    <section id="features" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          FEATURES
        </motion.p>
        <motion.h2
          style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 600, marginBottom: 72, maxWidth: 520, lineHeight: 1.2 }}
          initial={{ opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          Eight instruments. One clear verdict.
        </motion.h2>

        {/* Feature 1 — full-width ledger panel with live counting number */}
        <motion.div
          style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 40, marginBottom: 64 }}
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="label-xs mb-2">01 — TRUE COST INTELLIGENCE</p>
              <p style={{ fontFamily: 'Fraunces, serif', fontSize: 24, fontWeight: 600, marginBottom: 8, lineHeight: 1.3 }}>
                The true price of borrowed capital.
              </p>
              <p style={{ fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.7, maxWidth: 380 }}>
                Every fee, every interest rupee, and every mandatory charge — summed into one honest figure before you commit.
              </p>
            </div>
            <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', padding: '24px 28px', borderRadius: 'var(--radius-sm)' }}>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 4 }}>
                TRUE COST ON ₹5,00,000 LOAN
              </p>
              {isInView && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 'clamp(36px, 5vw, 52px)', fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
                  <MonoNumber value={BREAKDOWN_A.trueCost} prefix="₹" duration={800} />
                </p>
              )}
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-warn)', marginTop: 8 }}>
                +₹{BREAKDOWN_A.costAbovePrincipal.toLocaleString('en-IN')} paid above borrowed principal
              </p>
            </div>
          </div>
        </motion.div>

        {/* Features 2, 3, 4, 5, 6, 7 in 6 completely distinct layouts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          {/* Feature 02 — AI Affordability (Real Mini Analog Arc) */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2">02 — AI AFFORDABILITY ANALYSIS</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Analog Risk Gauge</p>
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.6, marginBottom: 16 }}>
              A real analog dial mapping your debt-to-income ratio across 4 muted zones. Not a progress bar.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--color-hairline)', paddingTop: 16 }}>
              <div>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 28, fontWeight: 600 }}>82</span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-charcoal)' }}>/100</span>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: '#5C7A52', fontWeight: 600 }}>COMFORTABLE</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>REMAINING MONTHLY CASH</span>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>₹5,866</p>
              </div>
            </div>
          </div>

          {/* Feature 03 — Hidden Cost Detection (Interactive Stack in --warn) */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2" style={{ color: 'var(--color-warn)' }}>03 — HIDDEN COST DETECTION</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Flagged Clauses Stack</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
              {[
                { title: 'FORECLOSURE CHARGE — 4%', detail: 'Costs roughly ₹18,400 to close early. Challenge this if floating rate.' },
                { title: 'LATE PAYMENT PENALTY — ₹500/mo', detail: 'Compounds monthly on delayed EMIs.' },
                { title: 'BUNDLED INSURANCE — ₹8,200', detail: 'Added to principal unless explicitly declined.' },
              ].map((c, i) => (
                <div
                  key={c.title}
                  onClick={() => setFlaggedExpanded(flaggedExpanded === i ? null : i)}
                  style={{
                    borderLeft: '2px solid var(--color-warn)',
                    padding: '8px 12px',
                    background: 'rgba(181,84,31,0.05)',
                    cursor: 'pointer',
                    borderRadius: '0 2px 2px 0',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-warn)' }}>{c.title}</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>{flaggedExpanded === i ? '▲' : '▼'}</span>
                  </div>
                  {flaggedExpanded === i && (
                    <p style={{ fontSize: 12, color: 'var(--color-ink)', marginTop: 4, lineHeight: 1.5 }}>{c.detail}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Feature 04 — Loan PDF Scanner (Real Dropzone Preview) */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2">04 — LOAN PDF SCANNER</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Sanction Letter OCR</p>
            <div
              style={{
                border: '1px dashed var(--color-hairline)',
                padding: '24px 16px',
                textAlign: 'center',
                background: 'var(--color-paper-dim)',
                borderRadius: 'var(--radius-sm)',
                marginTop: 12,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div className="scan-beam-v" style={{ height: 1, opacity: 0.7 }} />
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-ink)' }}>⌖ DROP SANCTION LETTER HERE</p>
              <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 4 }}>PDF, PNG, JPG under 10MB • Zero data retention</p>
            </div>
          </div>

          {/* Feature 05 — What-If Simulator (Draggable Interactive Mini Slider) */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <p className="label-xs mb-2">05 — WHAT-IF SIMULATOR</p>
              <span className="stamp" style={{ fontSize: 9 }}>DRAG TO TEST</span>
            </div>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Live Instrument Sliders</p>
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>TENURE</span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600 }}>{miniTenure} months ({(miniTenure / 12).toFixed(1)} yrs)</span>
              </div>
              <input
                type="range"
                min={12}
                max={84}
                step={6}
                value={miniTenure}
                onChange={(e) => setMiniTenure(Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--color-hairline)' }}>
                <div>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>EMI</span>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600 }}>₹{miniEMI.toLocaleString('en-IN')}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>TOTAL INTEREST</span>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600, color: 'var(--color-warn)' }}>₹{miniTotalInterest.toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 06 — Personalized Recommendation (Printed Verdict Pull-Quote) */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2">06 — PERSONALIZED RECOMMENDATION</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 22, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.3, marginBottom: 12 }}>
              "We'd lean toward Apex Bank."
            </p>
            <div style={{ borderLeft: '2px solid var(--color-signal)', paddingLeft: 12, background: 'rgba(198,241,53,0.06)', padding: '10px 12px' }}>
              <p style={{ fontSize: 12, color: 'var(--color-charcoal)', lineHeight: 1.6 }}>
                ✓ ₹61,000 less total payout &nbsp;•&nbsp; ✓ Shorter interest exposure &nbsp;•&nbsp; ⚠ Higher monthly EMI
              </p>
            </div>
          </div>

          {/* Feature 07 — Explainable AI (Two-Column Claim/Because Ledger) */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2">07 — EXPLAINABLE AI</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Claim / Calculation Ledger</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12, fontSize: 12 }}>
              <div style={{ padding: '8px 10px', background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)' }}>
                <p className="label-xs" style={{ fontSize: 9 }}>AI CLAIM</p>
                <p style={{ marginTop: 4, color: 'var(--color-ink)', fontWeight: 500 }}>Loan B is ₹61,000 costlier</p>
              </div>
              <div style={{ padding: '8px 10px', background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)' }}>
                <p className="label-xs" style={{ fontSize: 9 }}>DETERMINISTIC PROOF</p>
                <p style={{ marginTop: 4, fontFamily: 'IBM Plex Mono', color: 'var(--color-charcoal)' }}>₹6.47L (B) − ₹5.86L (A)</p>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 08 — Full-Width Interactive Loan Loupe */}
        <motion.div
          id="compare"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 40, marginTop: 0, scrollMarginTop: '64px' }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-center">
            <div>
              <p className="label-xs mb-2">08 — LOAN COMPARISON</p>
              <p style={{ fontFamily: 'Fraunces, serif', fontSize: 24, fontWeight: 600, marginBottom: 10, lineHeight: 1.3 }}>The Loupe.</p>
              <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.65 }}>
                Drag the circular lens or use arrow keys across two loans. Outside: plain EMI. Inside: the true cost breakdown that EMI was hiding.
              </p>
            </div>
            <div className="lg:col-span-2">
              {isInView && (
                <LoanLoupe
                  slotA={{ label: 'Apex Bank', emi: BREAKDOWN_A.emi, breakdown: BREAKDOWN_A }}
                  slotB={{ label: 'Nova Finance', emi: BREAKDOWN_B.emi, breakdown: BREAKDOWN_B }}
                  loupeDiameter={150}
                />
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Landing Page ─────────────────────────────────────────────────────────────

export function LandingPage() {
  const navigate = useNavigate();
  const { dispatch } = useAppStore();

  const handleDemo = () => {
    dispatch({ type: 'SET_DEMO_MODE', demo: true });
    navigate('/analyze');
  };

  return (
    <div style={{ background: 'var(--color-paper)', minHeight: '100vh' }}>
      {/* ─── Hero ─────────────────────────────────────────────── */}
      <section id="product" style={{ paddingTop: 100, paddingBottom: 80 }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 80 }}>
            <LoanlyLogo size="md" />
            <button
              className="label-xs"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-charcoal)' }}
              onClick={handleDemo}
            >
              Try Demo →
            </button>
          </div>

          {/* Asymmetric hero layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <div style={{ display: 'inline-block', marginBottom: 20 }}>
                <span className="label-xs-signal">AI LOAN INTELLIGENCE</span>
              </div>
              <h1
                style={{
                  fontFamily: 'Fraunces, serif',
                  fontSize: 'clamp(40px, 6vw, 72px)',
                  fontWeight: 600,
                  lineHeight: 1.05,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-ink)',
                  marginBottom: 24,
                }}
              >
                Your EMI is only half the story.
              </h1>
              <p
                style={{
                  fontSize: 16,
                  lineHeight: 1.7,
                  color: 'var(--color-charcoal)',
                  marginBottom: 36,
                  maxWidth: 440,
                }}
              >
                LoanWise scans a loan the way a radiologist scans a body — surfacing the true cost, the hidden charges, and whether it actually fits your finances.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <button className="btn-ink" onClick={() => navigate('/analyze')}>
                  Analyze My Loan →
                </button>
                <a
                  href="#how-it-works"
                  style={{
                    fontFamily: 'Public Sans',
                    fontSize: 13,
                    fontWeight: 500,
                    color: 'var(--color-charcoal)',
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                >
                  See How It Works
                </a>
              </div>
            </motion.div>

            {/* Right — The Loupe live preview */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            >
              <div
                style={{
                  background: 'var(--color-paper-dim)',
                  border: '1px solid var(--color-hairline)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '32px 24px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <span className="label-xs">INTERACTIVE DIAGNOSTIC</span>
                  <span className="stamp">✓ Live</span>
                </div>
                <LoanLoupe
                  slotA={{ label: 'Apex Bank', emi: BREAKDOWN_A.emi, breakdown: BREAKDOWN_A }}
                  slotB={{ label: 'Nova Finance', emi: BREAKDOWN_B.emi, breakdown: BREAKDOWN_B }}
                  loupeDiameter={160}
                />
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', textAlign: 'center', marginTop: 16 }}>
                  ₹5,00,000 principal &nbsp;•&nbsp; 36 mo vs 48 mo
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Problem Section ───────────────────────────────────── */}
      <ProblemSection />

      {/* ─── What LOANLY Sees ──────────────────────────────────── */}
      <ProcessLedger />

      {/* ─── 8 Distinct Features ───────────────────────────────── */}
      <FeaturesSection />

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer style={{ borderTop: '1px solid var(--color-hairline)', padding: '60px 0', background: 'var(--color-paper)' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 32 }}>
          <div>
            <LoanlyLogo size="md" />
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 12, maxWidth: 300, lineHeight: 1.6 }}>
              Every loan, exposed. Your AI financial decision layer.
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 16, fontStyle: 'italic', color: 'var(--color-ink)', maxWidth: 320 }}>
              "This isn't an EMI calculator. This is an AI financial decision engine."
            </p>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', marginTop: 12 }}>
              © 2026 LoanWise &nbsp;•&nbsp; Prototype Edition
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
