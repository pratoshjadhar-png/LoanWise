/**
 * LandingPage — LOANLY homepage.
 * Hero → RBI Rate-Reset Banner → Problem → 10 Categories → Loan X-Ray Preview → AI Advisor → Features → FAQs → Footer
 * All demo numbers derived live from financialEngine (no hardcoded ₹61,000-style values).
 */

import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { LoanlyLogo } from '../components/ui/LoanlyLogo';
import { LoanLoupe } from '../components/loupe/LoanLoupe';
import { MonoNumber } from '../components/ui/MonoNumber';
import { calculateLoanBreakdown, calculateEMI } from '../engine/financialEngine';
import { DEMO_LENDERS } from '../engine/demoData';

// Pre-computed for demo consistency (fictional lenders only)
const LOAN_A_INPUT = DEMO_LENDERS[0].input; // Apex Bank
const LOAN_B_INPUT = DEMO_LENDERS[1].input; // Nova Finance
const BREAKDOWN_A = calculateLoanBreakdown(LOAN_A_INPUT);
const BREAKDOWN_B = calculateLoanBreakdown(LOAN_B_INPUT);
const TRUE_COST_DIFF = BREAKDOWN_B.trueCost - BREAKDOWN_A.trueCost;
const EMI_DIFF = Math.abs(BREAKDOWN_A.emi - BREAKDOWN_B.emi);

// ─── 10 Loan Categories ─────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 'home', label: 'Home Loan', summary: '85/80/75% tiered LTV caps · floating 0% foreclosure (RBI 2025)' },
  { id: 'personal', label: 'Personal Loan', summary: 'Unsecured · KFS-mandated APR disclosure · 0% floating foreclosure' },
  { id: 'car', label: 'Car Loan', summary: 'On-road funding · depreciation-aware true cost · foreclosure rules' },
  { id: 'education', label: 'Education Loan', summary: 'Moratorium capitalization · section 80E benefit · interest saved' },
  { id: 'gold', label: 'Gold Loan', summary: 'Tiered LTV 85/80/75% (Apr 2026) · bullet repayment risk · auction buffer' },
  { id: 'lap', label: 'Loan Against Property', summary: 'Data not available · unverified category · no rates shown' },
  { id: 'business_msme', label: 'Business / MSME Loan', summary: 'Data not available · unverified category · no rates shown' },
  { id: 'two_wheeler', label: 'Two-Wheeler Loan', summary: 'Data not available · unverified category · no rates shown' },
  { id: 'las', label: 'Loan Against Securities', summary: 'Data not available · unverified category · no rates shown' },
  { id: 'agriculture', label: 'Agriculture Loan', summary: 'Data not available · unverified category · no rates shown' },
];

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
  const [expanded, setExpanded] = useState<string | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section id="how-it-works" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper)' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          WHAT LOANLY SEES
        </motion.p>
        <motion.h2
          style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600, marginBottom: 48, lineHeight: 1.2 }}
          initial={{ opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}>
          The method, not the magic.
        </motion.h2>
        <div>
          {PROCESS_STEPS.map((step) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 8 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              style={{ cursor: 'pointer' }}
              onClick={() => setExpanded(expanded === step.n ? null : step.n)}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>{step.n}</span>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, letterSpacing: '0.04em', color: 'var(--color-ink)' }}>{step.label}</span>
                </div>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>{expanded === step.n ? '−' : '+'}</span>
              </div>
              <AnimatePresence>
                {expanded === step.n && (
                  <motion.p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 8, paddingLeft: 32, lineHeight: 1.6 }}>{step.desc}</motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── RBI Rate-Reset Banner ───────────────────────────────────────────────────

function OfferCheckRail() {
  const checks = [
    { number: '01', label: 'THE DOCUMENT', detail: 'What the offer actually states, with page references where available.' },
    { number: '02', label: 'THE MATH', detail: 'EMI, fees, APR, and net disbursal recalculated from the stated terms.' },
    { number: '03', label: 'THE OPEN QUESTIONS', detail: 'Missing or uncertain terms stay visible for you to verify.' },
  ];

  return (
    <section aria-label="How LOANLY checks an offer" style={{ padding: '20px 0', background: 'var(--color-paper-dim)', borderTop: '1px solid var(--color-hairline)', borderBottom: '1px solid var(--color-hairline)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        {checks.map((check) => (
          <div key={check.number} style={{ padding: '18px 22px', borderLeft: '1px solid var(--color-hairline)' }}>
            <p className="label-xs" style={{ marginBottom: 7 }}>{check.number} / {check.label}</p>
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.55, margin: 0 }}>{check.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Problem Section ──────────────────────────────────────────────────────────

function ProblemSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const [revealed, setRevealed] = useState(false);

  return (
    <section style={{ padding: '100px 0', background: 'var(--color-paper-dim)', borderTop: '1px solid var(--color-hairline)' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          THE PROBLEM
        </motion.p>
        <motion.h2
          ref={ref}
          style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4.5vw, 46px)', fontWeight: 600, lineHeight: 1.15, marginBottom: 14, maxWidth: 620, color: 'var(--color-ink)' }}
          initial={{ opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}>
          A lower EMI doesn't always mean a cheaper loan.
        </motion.h2>
        <p className="label-xs" style={{ marginBottom: 30 }}>FICTIONAL ILLUSTRATION · NOT REAL LENDER OFFERS</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-9">
          {[
            { name: 'Loan A — Apex Bank', loan: BREAKDOWN_A, rate: LOAN_A_INPUT.annualRate },
            { name: 'Loan B — Nova Finance', loan: BREAKDOWN_B, rate: LOAN_B_INPUT.annualRate },
          ].map((item) => (
            <motion.div key={item.name} style={{ background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', padding: '24px 28px', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
                <span className="label-xs">{item.name}</span>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>{item.rate}% p.a.</span>
              </div>
              <div style={{ marginBottom: 20 }}>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', marginBottom: 2 }}>MONTHLY PAYMENT</p>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 32, fontWeight: 600, color: 'var(--color-ink)' }}>₹{item.loan.emi.toLocaleString('en-IN')}<span style={{ fontSize: 13, fontWeight: 400 }}> /mo</span></p>
              </div>
              {revealed ? (
                <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>TOTAL REPAYMENT</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>₹{item.loan.totalRepayment.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>TOTAL INTEREST</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: 'var(--color-warn)' }}>+₹{item.loan.totalInterest.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--color-hairline)' }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-ink)' }}>TRUE COST</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>₹{item.loan.trueCost.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ) : (
                <div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 14 }}><span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>True-cost details are hidden. Reveal the sample to compare.</span></div>
              )}
            </motion.div>
          ))}
        </div>

        {revealed && (
          <div style={{ borderLeft: '3px solid var(--color-signal)', paddingLeft: 20, background: 'rgba(198,241,53,0.06)', padding: '16px 20px' }}>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(18px, 2.5vw, 26px)', fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.3 }}>₹{TRUE_COST_DIFF.toLocaleString('en-IN')} extra — just to save ₹{EMI_DIFF.toLocaleString('en-IN')} a month.</p>
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 6 }}>Loan B has a lower EMI. Loan A has a lower true cost. LOANLY shows you both sides.</p>
          </div>
        )}

        <div style={{ marginTop: 32, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <button className="btn-ink" style={{ flex: 1 }} onClick={() => setRevealed(!revealed)}>{revealed ? 'Hide Cost Scan' : 'Reveal True Cost Scan →'}</button>
          <Link className="label-xs" to="/xray" style={{ background: 'none', border: '1px solid var(--color-hairline)', padding: '12px 18px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', flex: 1, textAlign: 'center', textDecoration: 'none' }}>Inspect your own offer →</Link>
        </div>
      </div>
    </section>
  );
}

// ─── 10 Categories Grid ─────────────────────────────────────────────────────

function CategoriesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section id="categories" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          LOAN CATEGORIES
        </motion.p>
        <motion.h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 600, marginBottom: 8 }}>Ten categories. One honest lens.</motion.h2>
        <p style={{ fontSize: 14, color: 'var(--color-charcoal)', marginBottom: 48, maxWidth: 520, lineHeight: 1.6 }}>
          Every category carries its own RBI rulebook — tiered LTV, moratorium capitalization, foreclosure bans. We surface what applies to yours.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 16 }}>
          {CATEGORIES.map((cat) => {
            const noData = cat.id === 'lap' || cat.id === 'business_msme' || cat.id === 'two_wheeler' || cat.id === 'las' || cat.id === 'agriculture';
            return (
              <article key={cat.id} style={{ border: '1px solid var(--color-hairline)', background: 'var(--color-paper)', padding: '20px 16px', borderRadius: 'var(--radius-sm)', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-ink)' }}>{cat.label}</span>
                <p style={{ fontSize: 11.5, color: 'var(--color-charcoal)', lineHeight: 1.5, margin: 0 }}>{cat.summary}</p>
                {noData && <span style={{ fontSize: 10, color: 'var(--color-warn)', fontWeight: 600 }}>Data not available — unverified category</span>}
              </article>
            );
          })}
        </div>

        <p style={{ marginTop: 32, fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>
          Rates shown for researched categories are indicative benchmarks — always check the bank's own page and KFS before signing.
        </p>
      </div>
    </section>
  );
}

// ─── Loan X-Ray Preview ─────────────────────────────────────────────────────

function XRayPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section id="xray" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper-dim)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>LOAN X-RAY</motion.p>
            <motion.h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 600, marginBottom: 16 }}>Upload your sanction letter. See what's really inside.</motion.h2>
            <p style={{ fontSize: 14, color: 'var(--color-charcoal)', marginBottom: 24, lineHeight: 1.6 }}>
              Real PDF.js extraction of sanction letters and Key Fact Statements. Page-level citations, KFS vs computed APR reconciliation, clause risk cards, and a printable Branded Truth Report.
            </p>
            <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--color-charcoal)', fontSize: 13, lineHeight: 1.8 }}>
              <li>Document text + field extraction with page references where available</li>
              <li>KFS APR vs computed APR reconciliation</li>
              <li>RBI foreclosure &amp; penal-charge legality check</li>
              <li>Printable one-page Branded Truth Report</li>
            </ul>
          </div>
          <div style={{ background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)' }}>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 12 }}>SANCTION LETTER PREVIEW</p>
            <div style={{ border: '1px dashed var(--color-hairline)', background: 'var(--color-paper-dim)', padding: '20px', borderRadius: 'var(--radius-sm)', fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)', lineHeight: 1.7 }}>
              <p style={{ marginBottom: 8 }}>Key Fact Statement — Sample</p>
              <p>• Principal: ₹5,00,000 &nbsp;• Rate: 10.50% p.a. (floating, EBLR)</p>
              <p>• Tenure: 36 months &nbsp;• EMI: ₹{BREAKDOWN_A.emi.toLocaleString('en-IN')}</p>
              <p>• Processing fee: ₹5,000 + 18% GST = ₹5,900</p>
              <p>• <strong>Foreclosure: 0% — compliant with RBI 2025 floating-rate rule</strong></p>
              <p style={{ marginTop: 10, color: 'var(--color-warn)' }}>⚠ Reconciliation: KFS APR matches computed APR (0 variance)</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── AI Advisor Preview ─────────────────────────────────────────────────────

function AIAdvisorPreview() {
  const { dispatch } = useAppStore();
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)' }}>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 12 }}>CONVERSATIONAL AI ADVISOR · FICTIONAL SAMPLE</p>
            <div style={{ border: '1px solid var(--color-hairline)', background: 'var(--color-paper)', padding: '18px 20px', borderRadius: 'var(--radius-sm)', fontFamily: 'IBM Plex Mono', fontSize: 11.5, color: 'var(--color-charcoal)', lineHeight: 1.7, marginBottom: 12 }}>
              <p style={{ marginBottom: 6, color: 'var(--color-ink)', fontWeight: 600 }}>User: "Should I pick the lower EMI or the lower total cost?"</p>
              <p style={{ marginBottom: 6 }}>LOANLY: "In this fictional example, Apex’s calculated true cost is ₹{TRUE_COST_DIFF.toLocaleString('en-IN')} lower across the stated terms, while its EMI is ₹{EMI_DIFF.toLocaleString('en-IN')} higher per month."</p>
              <p style={{ marginBottom: 0, color: 'var(--color-charcoal)' }}>• EN/HI supported · every number cites its source</p>
            </div>
            <button className="btn-ink" style={{ width: '100%' }} onClick={() => dispatch({ type: 'SET_AI_ADVISOR_OPEN', open: true })}>Open AI Advisor →</button>
          </div>
          <div>
            <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>AI ADVISOR</motion.p>
            <motion.h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 600, marginBottom: 16 }}>Ask in Hindi or English. Every answer cites its source.</motion.h2>
            <p style={{ fontSize: 14, color: 'var(--color-charcoal)', marginBottom: 24, lineHeight: 1.6 }}>
              The conversational advisor reads your document, explains RBI rules in plain language, and never invents a rate. It abstains on non-public queries and flags unverified numbers.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn-ink" onClick={() => { dispatch({ type: 'SET_LANGUAGE', language: 'en' }); dispatch({ type: 'SET_AI_ADVISOR_OPEN', open: true }); }}>Try in English</button>
              <button className="btn-paper" onClick={() => { dispatch({ type: 'SET_LANGUAGE', language: 'hi' }); dispatch({ type: 'SET_AI_ADVISOR_OPEN', open: true }); }}>हिंदी में आज़माएँ</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Features Section (8 Distinct Layouts) ───────────────────────────────────

function FeaturesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  const [miniTenure, setMiniTenure] = useState(36);
  const miniEMI = calculateEMI(500000, 10.5, miniTenure);
  const miniTotalInterest = Math.max(0, (miniEMI * miniTenure) - 500000);

  return (
    <section id="features" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>FEATURES</motion.p>
        <motion.h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 600, marginBottom: 16, maxWidth: 520, lineHeight: 1.2 }}>Eight instruments. One clear verdict.</motion.h2>
        <p style={{ fontSize: 12, color: 'var(--color-charcoal)', marginBottom: 56 }}>Illustrative interface values only. Sample lenders and amounts are fictional, not market offers.</p>

        {/* Feature 01 — True Cost Intelligence */}
        <motion.div style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 40, marginBottom: 64 }} initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="label-xs mb-2">01 — TRUE COST INTELLIGENCE</p>
              <p style={{ fontFamily: 'Fraunces, serif', fontSize: 24, fontWeight: 600, marginBottom: 8, lineHeight: 1.3 }}>The true price of borrowed capital.</p>
              <p style={{ fontSize: 14, color: 'var(--color-charcoal)', lineHeight: 1.7, maxWidth: 380 }}>Every fee, every interest rupee, and every mandatory charge — summed into one honest figure before you commit.</p>
            </div>
            <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', padding: '24px 28px', borderRadius: 'var(--radius-sm)' }}>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: '0.1em', color: 'var(--color-charcoal)', marginBottom: 4 }}>TRUE COST ON ₹5,00,000 LOAN</p>
              {isInView && (
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 'clamp(36px, 5vw, 52px)', fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
                  <MonoNumber value={BREAKDOWN_A.trueCost} prefix="₹" duration={800} />
                </p>
              )}
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-warn)', marginTop: 8 }}>+₹{BREAKDOWN_A.costAbovePrincipal.toLocaleString('en-IN')} paid above borrowed principal</p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          {/* Feature 02 — AI Affordability */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2">02 — AI AFFORDABILITY ANALYSIS</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Analog Risk Gauge</p>
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.6, marginBottom: 16 }}>A real analog dial mapping your debt-to-income ratio across 4 muted zones. Not a progress bar.</p>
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

          {/* Feature 03 — Hidden Cost Detection */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2" style={{ color: 'var(--color-warn)' }}>03 — HIDDEN COST DETECTION</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Flagged Clauses Stack</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
              {[['FORECLOSURE CHARGE — 4%', 'Costs roughly ₹18,400 to close early. Challenge this if floating rate.'], ['LATE PAYMENT PENALTY — ₹500/mo', 'Compounds monthly on delayed EMIs.'], ['BUNDLED INSURANCE — ₹8,200', 'Added to principal unless explicitly declined.']].map((c) => (
                <div key={c[0]} style={{ borderLeft: '2px solid var(--color-warn)', padding: '8px 12px', background: 'rgba(181,84,31,0.05)', borderRadius: '0 2px 2px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-warn)' }}>{c[0]}</span>
                    <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>▼</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--color-ink)', marginTop: 4, lineHeight: 1.5 }}>{c[1]}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Feature 04 — Loan PDF Scanner */}
          <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
            <p className="label-xs mb-2">04 — LOAN PDF SCANNER</p>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Sanction Letter OCR</p>
            <div style={{ border: '1px dashed var(--color-hairline)', padding: '24px 16px', textAlign: 'center', background: 'var(--color-paper-dim)', borderRadius: 'var(--radius-sm)', marginTop: 12 }}>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-ink)' }}>⌖ DROP SANCTION LETTER HERE</p>
              <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 4 }}>PDF, PNG, JPG, TXT, CSV, MD · 10MB limit</p>
            </div>
          </div>

          {/* Feature 05 — What-If Simulator */}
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
              <input type="range" min={12} max={84} step={6} value={miniTenure} onChange={(e) => setMiniTenure(Number(e.target.value))} style={{ width: '100%', cursor: 'pointer' }} />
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
        </div>

        {/* Feature 06 — Personalized Recommendation (live computed values) */}
        <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)', marginBottom: 64 }}>
          <p className="label-xs mb-2">06 — PERSONALIZED RECOMMENDATION</p>
          <p style={{ fontFamily: 'Fraunces, serif', fontSize: 22, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.3, marginBottom: 12 }}>"We'd lean toward Apex Bank."</p>
          <div style={{ borderLeft: '2px solid var(--color-signal)', paddingLeft: 12, background: 'rgba(198,241,53,0.06)', padding: '10px 12px' }}>
            <p style={{ fontSize: 12, color: 'var(--color-charcoal)', lineHeight: 1.6 }}>
              ✓ ₹{TRUE_COST_DIFF.toLocaleString('en-IN')} less total payout &nbsp;•&nbsp; ✓ Shorter interest exposure &nbsp;•&nbsp; ⚠ Higher monthly EMI by ₹{EMI_DIFF.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Feature 07 — Explainable AI (live computed values) */}
        <div style={{ border: '1px solid var(--color-hairline)', padding: '28px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)', marginBottom: 64 }}>
          <p className="label-xs mb-2">07 — EXPLAINABLE AI</p>
          <p style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Claim / Calculation Ledger</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12, fontSize: 12 }}>
            <div style={{ padding: '8px 10px', background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)' }}>
              <p className="label-xs" style={{ fontSize: 9 }}>AI CLAIM</p>
              <p style={{ marginTop: 4, color: 'var(--color-ink)', fontWeight: 500 }}>Nova Finance is ₹{TRUE_COST_DIFF.toLocaleString('en-IN')} costlier than Apex Bank</p>
            </div>
            <div style={{ padding: '8px 10px', background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)' }}>
              <p className="label-xs" style={{ fontSize: 9 }}>DETERMINISTIC PROOF</p>
              <p style={{ marginTop: 4, fontFamily: 'IBM Plex Mono', color: 'var(--color-charcoal)' }}>₹{BREAKDOWN_B.trueCost.toLocaleString('en-IN')} (B) − ₹{BREAKDOWN_A.trueCost.toLocaleString('en-IN')} (A) = ₹{TRUE_COST_DIFF.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        {/* Feature 08 — Full-Width Interactive Loan Loupe */}
        <motion.div id="compare" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 40, marginTop: 0 }}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-center">
            <div>
              <p className="label-xs mb-2">08 — LOAN COMPARISON</p>
              <p style={{ fontFamily: 'Fraunces, serif', fontSize: 24, fontWeight: 600, marginBottom: 10, lineHeight: 1.3 }}>The Loupe.</p>
              <p style={{ fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.65 }}>Drag the circular lens or use arrow keys across two loans. Outside: plain EMI. Inside: the true cost breakdown that EMI was hiding.</p>
            </div>
            <div className="lg:col-span-2">
              {isInView && (
                <LoanLoupe slotA={{ label: 'Apex Bank', emi: BREAKDOWN_A.emi, breakdown: BREAKDOWN_A }} slotB={{ label: 'Nova Finance', emi: BREAKDOWN_B.emi, breakdown: BREAKDOWN_B }} loupeDiameter={150} />
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── FAQs ───────────────────────────────────────────────────────────────────

function FAQsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const FAQS = [
    { q: 'Is LOANLY an EMI calculator?', a: 'No. It is a loan intelligence platform — it scans a loan offer and shows true cost, hidden charges, affordability, scenario impact, and a plain-language recommendation.' },
    { q: 'What can a rate reset change?', a: 'A rate reset can affect the interest rate, EMI, tenure, or more than one of these. Compare your lender’s notice with the updated repayment schedule and ask which options apply to your offer.' },
    { q: 'Are there foreclosure charges on floating-rate loans?', a: 'No. Under RBI Pre-payment Charges Directions 2025 (effective 1 Jan 2026), floating-rate individual non-business loans carry 0% foreclosure/prepayment charges with zero lock-in. Fixed loans may charge only if disclosed in the KFS.' },
    { q: 'Are the bank rates real?', a: 'Researched categories (home, personal, car, education, gold) show indicative benchmarks with [H]/[M]/[L] confidence tags. Five categories are unverified and marked "Data not available". Fictional lenders (Apex Bank, Nova Finance, Urban Credit) are used only in demos.' },
    { q: 'Is my document data stored?', a: 'No. PDF extraction runs locally in the browser via PDF.js. No document text is retained or transmitted unless you explicitly save it.' },
  ];

  return (
    <section id="faq" ref={ref} style={{ padding: '100px 0', background: 'var(--color-paper-dim)' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px' }}>
        <motion.p className="label-xs mb-3" initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}}>FAQS</motion.p>
        <motion.h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 600, marginBottom: 40 }}>Questions borrowers actually ask.</motion.h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {FAQS.map((f, i) => (
            <div key={i} style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
              <button onClick={() => setOpenIdx(openIdx === i ? null : i)} style={{ width: '100%', textAlign: 'left', padding: '16px 20px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: 'var(--color-ink)', margin: 0 }}>{f.q}</p>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>{openIdx === i ? '▲' : '▼'}</span>
              </button>
              {openIdx === i && (
                <div style={{ padding: '0 20px 16px', fontSize: 13, color: 'var(--color-charcoal)', lineHeight: 1.7 }}>{f.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Landing Page ─────────────────────────────────────────────────────────────

export function LandingPage() {
  return (
    <div style={{ background: 'var(--color-paper)', minHeight: '100vh' }}>
      {/* ─── Hero ─────────────────────────────────────────────── */} 
      <section id="product" style={{ paddingTop: 76, paddingBottom: 72 }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
              <div style={{ display: 'inline-block', marginBottom: 18 }}>
                <span className="label-xs-signal">INDEPENDENT OFFER CHECK</span>
              </div>
              <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(40px, 6vw, 72px)', fontWeight: 600, lineHeight: 1.05, letterSpacing: '-0.02em', color: 'var(--color-ink)', marginBottom: 22 }}>
                Bring us the offer you already have.
              </h1>
              <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--color-charcoal)', marginBottom: 28, maxWidth: 470 }}>
                We’ll show the math, the evidence, what’s uncertain, and what to ask next — before you commit.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Link className="btn-ink" to="/xray">Inspect my offer →</Link>
                <Link className="btn-paper" to="/compare">Compare sample offers</Link>
              </div>
              <p className="label-xs" style={{ marginTop: 22, fontSize: 10 }}>Your document first · transparent calculations · you stay in control</p>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}>
              <div className="film-inset" style={{ borderRadius: 'var(--radius-film)', padding: '26px 28px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 22 }}>
                  <span className="film-label">LOAN X-RAY / SAMPLE READOUT</span>
                  <span className="stamp stamp-signal">FICTIONAL SAMPLE</span>
                </div>
                <h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(21px, 3vw, 28px)', fontWeight: 600, lineHeight: 1.2, margin: '0 0 22px', color: 'var(--color-paper)' }}>One offer. Three layers of clarity.</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, paddingBottom: 18, borderBottom: '1px solid var(--color-film-line)' }}>
                  <div>
                    <p className="film-label" style={{ marginBottom: 5 }}>FROM SAMPLE TERMS</p>
                    <p className="film-value" style={{ fontSize: 14 }}>₹{LOAN_A_INPUT.principal.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="film-label" style={{ marginBottom: 5 }}>RATE / TENURE</p>
                    <p className="film-value" style={{ fontSize: 14 }}>{LOAN_A_INPUT.annualRate}% · {LOAN_A_INPUT.tenureMonths} mo</p>
                  </div>
                </div>
                <div style={{ paddingTop: 18 }}>
                  <p className="film-label" style={{ marginBottom: 12 }}>RECALCULATED BY LOANLY</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 14 }}>
                    <div><p className="film-label" style={{ marginBottom: 4 }}>MONTHLY EMI</p><p className="film-value-signal" style={{ margin: 0 }}>₹{BREAKDOWN_A.emi.toLocaleString('en-IN')}</p></div>
                    <div><p className="film-label" style={{ marginBottom: 4 }}>EFFECTIVE APR</p><p className="film-value" style={{ margin: 0 }}>{BREAKDOWN_A.effectiveAprPct.toFixed(2)}%</p></div>
                    <div><p className="film-label" style={{ marginBottom: 4 }}>UPFRONT FEES</p><p className="film-value" style={{ margin: 0 }}>₹{(BREAKDOWN_A.processingFee + BREAKDOWN_A.gst).toLocaleString('en-IN')}</p></div>
                  </div>
                </div>
                <p style={{ fontSize: 11, color: 'rgba(247,244,236,0.68)', margin: '20px 0 0', lineHeight: 1.5 }}>Illustration only — not a real lender offer or market quote.</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── RBI Rate-Reset Banner ────────────────────────────── */}
      <OfferCheckRail />

      {/* ─── Problem Section ──────────────────────────────────── */}
      <ProblemSection />

      {/* ─── What LOANLY Sees ─────────────────────────────────── */}
      <ProcessLedger />

      {/* ─── 10 Categories Grid ───────────────────────────────── */}
      <CategoriesSection />

      {/* ─── Loan X-Ray Preview ───────────────────────────────── */}
      <XRayPreview />

      {/* ─── AI Advisor Preview ───────────────────────────────── */}
      <AIAdvisorPreview />

      {/* ─── 8 Distinct Features ──────────────────────────────── */}
      <FeaturesSection />

      {/* ─── FAQs ─────────────────────────────────────────────── */}
      <FAQsSection />

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer style={{ borderTop: '1px solid var(--color-hairline)', padding: '60px 0 40px', background: 'var(--color-paper)' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32 }}>
          <div>
            <LoanlyLogo size="md" />
            <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 12, maxWidth: 300, lineHeight: 1.6 }}>Every loan, exposed. Your AI financial decision layer.</p>
          </div>
          <div>
            <p className="label-xs mb-3" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>Platform</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <li><a href="/analyze" style={{ color: 'var(--color-charcoal)', textDecoration: 'none', fontSize: 13 }}>Analyze My Loan</a></li>
              <li><a href="/compare" style={{ color: 'var(--color-charcoal)', textDecoration: 'none', fontSize: 13 }}>Compare Loans</a></li>
              <li><a href="#xray" style={{ color: 'var(--color-charcoal)', textDecoration: 'none', fontSize: 13 }}>Loan X-Ray</a></li>
              <li><a href="#categories" style={{ color: 'var(--color-charcoal)', textDecoration: 'none', fontSize: 13 }}>Categories</a></li>
            </ul>
          </div>
          <div>
            <p className="label-xs mb-3" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>Trust &amp; Compliance</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <li style={{ color: 'var(--color-charcoal)', fontSize: 13 }}>RBI 2025 Pre-payment Directions</li>
              <li style={{ color: 'var(--color-charcoal)', fontSize: 13 }}>KFS APR Disclosure Rules</li>
              <li style={{ color: 'var(--color-charcoal)', fontSize: 13 }}>DPDP Act 2023 Privacy</li>
            </ul>
          </div>
          <div>
            <p className="label-xs mb-3" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>Legal</p>
            <p style={{ color: 'var(--color-charcoal)', fontSize: 11, lineHeight: 1.6, margin: 0 }}>
              Prototype edition. Not financial advice. Demo lenders (Apex Bank, Nova Finance, Urban Credit) are fictional. Market rates are indicative benchmarks — verify on each bank's own page and KFS before signing.
            </p>
          </div>
        </div>
        <p style={{ marginTop: 40, fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', textAlign: 'center' }}>© 2026 LOANLY · Prototype Edition</p>
      </footer>
    </div>
  );
}
