/**
 * LandingPage — Radiograph & Ledger design.
 * Hero with live LoanLoupe → Problem → What LOANLY Sees → Features → Footer
 */

import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { LoanlyLogo } from '../components/ui/LoanlyLogo';
import { LoanLoupe } from '../components/loupe/LoanLoupe';
import { MonoNumber } from '../components/ui/MonoNumber';
import { calculateLoanBreakdown } from '../engine/financialEngine';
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
              transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                onClick={() => setExpanded(expanded === step.n ? null : step.n)}
                style={{
                  width: '100%', background: 'none', border: 'none', cursor: 'pointer',
                  textAlign: 'left', padding: '14px 0',
                  borderTop: '1px solid var(--color-hairline)',
                  display: 'flex', alignItems: 'center', gap: 16,
                }}
              >
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', letterSpacing: '0.08em', width: 24, flexShrink: 0 }}>
                  {step.n}
                </span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', letterSpacing: '0.05em', flex: 1 }}>
                  {step.label}
                </span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                  {expanded === step.n ? '−' : '+'}
                </span>
              </button>

              {expanded === step.n && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  style={{ overflow: 'hidden', paddingLeft: 40, paddingBottom: 14 }}
                >
                  <p style={{ fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.65 }}>{step.desc}</p>
                </motion.div>
              )}
            </motion.div>
          ))}
          <div style={{ borderTop: '1px solid var(--color-hairline)' }} />
        </div>
      </div>
    </section>
  );
}

// ─── Problem Section ───────────────────────────────────────────────────────────

function ProblemSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (isInView && !revealed) {
      const t = setTimeout(() => setRevealed(true), 600);
      return () => clearTimeout(t);
    }
  }, [isInView, revealed]);

  const diffEMI = BREAKDOWN_A.emi - BREAKDOWN_B.emi; // A higher EMI
  const diffCost = BREAKDOWN_B.trueCost - BREAKDOWN_A.trueCost; // B higher total

  return (
    <section style={{ padding: '100px 0', background: 'var(--color-paper-dim)' }} ref={ref}>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          THE PROBLEM
        </motion.p>
        <motion.h2
          style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4.5vw, 48px)', fontWeight: 600, lineHeight: 1.15, maxWidth: 560, marginBottom: 56 }}
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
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
              initial={{ opacity: 0, y: 16 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2 + i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: 'var(--color-paper)',
                border: '1px solid var(--color-hairline)',
                padding: '20px 20px 16px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <p className="label-xs mb-4">{item.name}</p>
              <div className="ledger-row">
                <span className="ledger-label">Interest rate</span>
                <span className="ledger-value">{item.rate}%</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Monthly EMI</span>
                <span className="ledger-value-lg">
                  {isInView ? <MonoNumber value={item.loan.emi} prefix="₹" duration={700} /> : '—'}
                </span>
              </div>
              {revealed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
                  <div className="ledger-row" style={{ position: 'relative' }}>
                    <span className="ledger-label">Total repayment</span>
                    <span className="ledger-value"><MonoNumber value={item.loan.trueCost} prefix="₹" duration={700} /></span>
                    {/* Scan beam */}
                    <div className="scan-beam" style={{ borderRadius: 0 }} />
                  </div>
                  <div className="ledger-row">
                    <span className="ledger-label">Cost above principal</span>
                    <span className="ledger-value" style={{ color: 'var(--color-warn)' }}>
                      +₹{item.loan.costAbovePrincipal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </motion.div>
              )}
              {!revealed && (
                <button
                  className="btn-ghost"
                  style={{ marginTop: 16, fontSize: 12 }}
                  onClick={() => setRevealed(true)}
                >
                  Reveal true cost →
                </button>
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

// ─── Features Section ─────────────────────────────────────────────────────────

function FeaturesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });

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

        {/* Feature 1 — full-width ledger panel */}
        <motion.div
          style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 40, marginBottom: 64 }}
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
            <div>
              <p className="label-xs mb-2">01 — TRUE COST INTELLIGENCE</p>
              <p style={{ fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.7, maxWidth: 300 }}>
                Every fee, every interest rupee, every hidden charge — summed into one honest number before you sign anything.
              </p>
            </div>
            <div style={{ fontFamily: 'IBM Plex Mono' }}>
              <p style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 4 }}>TRUE COST ON ₹5L LOAN</p>
              {isInView && <p style={{ fontSize: 52, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
                <MonoNumber value={BREAKDOWN_A.trueCost} prefix="₹" duration={800} />
              </p>}
              <p style={{ fontSize: 12, color: 'var(--color-warn)', marginTop: 4 }}>
                ₹{BREAKDOWN_A.costAbovePrincipal.toLocaleString('en-IN')} above principal
              </p>
            </div>
          </div>
        </motion.div>

        {/* Features 2–8 in distinct layouts */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0">
          {[
            { n: '02', title: 'AI Affordability Analysis', desc: 'A real analog dial — needle over arc, four zones. Not a progress bar.' },
            { n: '03', title: 'Hidden Cost Detection', desc: 'Foreclosure charges, bundled insurance, late fees — flagged before you commit.' },
            { n: '04', title: 'Loan PDF Scanner', desc: 'Drop the sanction letter. A scan-beam reads every term in under 2 seconds.' },
            { n: '05', title: 'What-If Simulator', desc: 'Change tenure or rate. Every dependent number recomputes live.' },
            { n: '06', title: 'Personalized Recommendation', desc: '"We\'d lean toward Loan A." A printed verdict, not a confidence score.' },
            { n: '07', title: 'Explainable AI', desc: 'Every claim traces to a calculation. No black-box reasoning.' },
          ].map((f, i) => (
            <motion.div
              key={f.n}
              initial={{ opacity: 0, y: 12 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2 + i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{
                borderTop: '1px solid var(--color-hairline)',
                borderLeft: i % 3 !== 0 ? '1px solid var(--color-hairline)' : 'none',
                padding: '28px 24px',
              }}
            >
              <p className="label-xs mb-3">{f.n} — {f.title.toUpperCase()}</p>
              <p style={{ fontFamily: 'Fraunces, serif', fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: 'var(--color-ink)', marginBottom: 10 }}>{f.title}</p>
              <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.65 }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Feature 8 — Loupe preview, full-width */}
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
              <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 10, lineHeight: 1.3 }}>The Loupe.</p>
              <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.65 }}>
                Drag a circular lens across two loans. Outside: plain EMI. Inside: the true cost breakdown that EMI was hiding.
              </p>
            </div>
            <div className="lg:col-span-2">
              {isInView && (
                <LoanLoupe
                  slotA={{ label: 'Apex Bank', emi: BREAKDOWN_A.emi, breakdown: BREAKDOWN_A }}
                  slotB={{ label: 'Nova Finance', emi: BREAKDOWN_B.emi, breakdown: BREAKDOWN_B }}
                  loupeDiameter={140}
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
              <p style={{
                fontSize: 17, lineHeight: 1.72, color: 'var(--color-charcoal)',
                maxWidth: 420, marginBottom: 36,
              }}>
                LoanWise scans a loan the way a radiologist scans a body — surfacing the true cost, the hidden charges, and whether it actually fits your finances, before you sign anything.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                <button className="btn-ink" style={{ fontSize: 15, padding: '13px 28px' }} onClick={() => navigate('/analyze')}>
                  Analyze My Loan →
                </button>
                <button className="btn-ghost" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
                  See How It Works
                </button>
              </div>
              <p style={{ marginTop: 20, fontSize: 12, color: 'var(--color-charcoal)', letterSpacing: '0.02em' }}>
                "See the loan behind the EMI."
              </p>
            </motion.div>

            {/* Right — live Loupe */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <div style={{ marginBottom: 12 }}>
                <p className="label-xs">DRAG THE LENS</p>
              </div>
              <LoanLoupe
                slotA={{ label: 'Apex Bank', emi: BREAKDOWN_A.emi, breakdown: BREAKDOWN_A }}
                slotB={{ label: 'Nova Finance', emi: BREAKDOWN_B.emi, breakdown: BREAKDOWN_B }}
                loupeDiameter={160}
              />
              <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="stamp stamp-signal">✓ Live Demo</span>
                <span style={{ fontSize: 12, color: 'var(--color-charcoal)' }}>Fictional data only — ₹5,00,000 loan</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <ProblemSection />
      <ProcessLedger />
      <FeaturesSection />

      {/* ─── Footer ──────────────────────────────────────────── */}
      <footer style={{
        background: 'var(--color-paper-dim)',
        borderTop: '1px solid var(--color-hairline)',
        padding: '48px 24px',
      }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <LoanlyLogo size="sm" />
            <p style={{ marginTop: 12, fontSize: 13, color: 'var(--color-charcoal)', fontStyle: 'italic', fontFamily: 'Fraunces, serif' }}>
              "This isn't an EMI calculator. This is an AI financial decision engine."
            </p>
            <p style={{ marginTop: 8, fontSize: 13, color: 'var(--color-charcoal)' }}>
              Every loan, exposed.
            </p>
          </div>
          <div style={{ maxWidth: 400 }}>
            <p style={{ fontSize: 12, color: 'var(--color-charcoal)', lineHeight: 1.75 }}>
              Your financial information is private. This prototype does not provide regulated financial advice. Scores shown are internal estimates — not official credit scores. LoanWise never requests bank passwords, UPI PIN, OTP, or card PIN.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
