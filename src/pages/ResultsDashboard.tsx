/**
 * ResultsDashboard — Radiograph & Ledger diagnostic dashboard
 * Asymmetric ledger layout.
 * Sections: Overview -> Loanly Fit Score -> True Cost (Film Inset) -> Affordability Dial
 *           -> Amortization Radiograph -> Hidden Charges -> Loan Anatomy
 *           -> Comparison with Loupe (3-Way) -> What-If Simulator -> Refinance Analyzer
 *           -> AI Recommendation -> Document Vault
 */

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { TrueCostReceipt } from '../components/results/TrueCostReceipt';
import { AffordabilityDial } from '../components/results/AffordabilityDial';
import { LoanAnatomy } from '../components/results/LoanAnatomy';
import { LoanComparison } from '../components/results/LoanComparison';
import { WhatIfSimulator } from '../components/results/WhatIfSimulator';
import { AIRecommendation } from '../components/results/AIRecommendation';
import { LoanlyFitScore } from '../components/results/LoanlyFitScore';
import { HiddenCostDetector } from '../components/results/HiddenCostDetector';
import { AmortizationRadiograph } from '../components/results/AmortizationRadiograph';
import { LoanHealthCheckup } from '../components/results/LoanHealthCheckup';
import { RefinanceAnalyzer } from '../components/results/RefinanceAnalyzer';
import { LoanScanner } from '../components/scanner/LoanScanner';
import {
  calculateLoanBreakdown,
  calculateAffordability,
  calculateLoanlyFitScore,
  LENDER_RED_FLAG_LIBRARY,
} from '../engine/financialEngine';
import { DEMO_LENDERS, DEMO_PROFILE } from '../engine/demoData';
import type { LoanEntry } from '../store/appStore';

function Section({
  id,
  children,
  dim = false,
}: {
  id?: string;
  children: React.ReactNode;
  dim?: boolean;
}) {
  return (
    <section
      id={id}
      style={{
        padding: '72px 0',
        background: dim ? 'var(--color-paper-dim)' : 'var(--color-paper)',
        borderTop: '1px solid var(--color-hairline)',
        scrollMarginTop: '56px',
      }}
    >
      <div style={{ maxWidth: 980, margin: '0 auto', padding: '0 24px' }}>
        {children}
      </div>
    </section>
  );
}

function LenderTabs({
  loans,
  selected,
  onSelect,
}: {
  loans: LoanEntry[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  return (
    <div style={{ display: 'flex', borderBottom: '1px solid var(--color-hairline)', overflowX: 'auto', position: 'relative' }}>
      {loans.map((l, i) => (
        <button
          key={l.id}
          onClick={() => onSelect(i)}
          style={{
            position: 'relative',
            padding: '12px 22px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'IBM Plex Mono',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: selected === i ? 'var(--color-ink)' : 'var(--color-charcoal)',
            transition: 'color 0.2s cubic-bezier(0.16,1,0.3,1)',
            whiteSpace: 'nowrap',
          }}
        >
          {l.name}
          {l.fitScore !== undefined && (
            <span style={{ marginLeft: 8, fontSize: 10, color: selected === i ? '#5C7A52' : 'var(--color-charcoal)' }}>
              {l.fitScore}/100
            </span>
          )}
          {selected === i && (
            <motion.div
              layoutId="activeLenderIndicator"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              style={{
                position: 'absolute',
                bottom: -1,
                left: 0,
                right: 0,
                height: 2,
                background: 'var(--color-ink)',
              }}
            />
          )}
        </button>
      ))}
    </div>
  );
}

export function ResultsDashboard() {
  const { state, dispatch } = useAppStore();
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [showBriefModal, setShowBriefModal] = useState(false);

  // Initialize demo lenders if store is empty
  useEffect(() => {
    if (state.loans.length === 0) {
      const profile = state.profile || DEMO_PROFILE;
      const initialLoans: LoanEntry[] = DEMO_LENDERS.map((l) => {
        const bd = calculateLoanBreakdown(l.input);
        return {
          id: l.id,
          name: l.name,
          input: l.input,
          breakdown: bd,
          fitScore: 0,
        };
      });

      const allBds = initialLoans.map((l) => l.breakdown!);
      const scoredLoans = initialLoans.map((l) => ({
        ...l,
        fitScore: calculateLoanlyFitScore(l.breakdown!, profile, allBds).score,
      }));

      dispatch({ type: 'SET_LOANS', loans: scoredLoans });
      dispatch({ type: 'SET_SELECTED_LOAN', index: 0 });

      const aff = calculateAffordability(profile, scoredLoans[0].breakdown!.emi);
      dispatch({ type: 'SET_AFFORDABILITY', result: aff });
    }
  }, [state.loans.length, state.profile, dispatch]);

  const selectedLoan = state.loans[state.selectedLoanIndex] || state.loans[0];
  const profile = state.profile || DEMO_PROFILE;

  if (!selectedLoan || !selectedLoan.breakdown) {
    return (
      <div style={{ padding: '120px 24px', textAlign: 'center', background: 'var(--color-paper)' }}>
        <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, color: 'var(--color-charcoal)' }}>
          Preparing financial radiograph...
        </p>
      </div>
    );
  }

  const breakdown = selectedLoan.breakdown;
  const fitScoreObj = calculateLoanlyFitScore(
    breakdown,
    profile,
    state.loans.map((l) => l.breakdown!)
  );

  const handlePrint = () => {
    window.print();
  };

  const handleCopyNegotiationBrief = () => {
    const text = `LOANWISE NEGOTIATION BRIEF
Lender: ${selectedLoan.name}
Loan Amount: ₹${breakdown.principal.toLocaleString('en-IN')}
Interest Rate: ${selectedLoan.input.annualRate}% | Tenure: ${selectedLoan.input.tenureMonths} Months
EMI: ₹${breakdown.emi.toLocaleString('en-IN')} | Processing Fee: ₹${breakdown.processingFee.toLocaleString('en-IN')}

KEY QUESTIONS & CHALLENGES:
1. Processing Fee: Request 50%-100% waiver. "I request processing fee waiver or capping per peer market quotes."
2. Prepayment Penalty: "Under RBI Master Directives, foreclosure fees on floating rate retail loans are strictly 0%. Please confirm."
3. Rate Benchmark: "Please state the Repo Rate (EBLR) spread and 3-month reset periodicity in the sanction letter."
4. Insurance Opt-Out: "I decline bundled credit shield insurance and maintain independent term coverage."`;

    navigator.clipboard.writeText(text);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2500);
  };

  return (
    <div style={{ background: 'var(--color-paper)', minHeight: '100vh' }}>
      {/* ── Sub-navigation / Document Header ── */}
      <header
        style={{
          borderBottom: '1px solid var(--color-hairline)',
          background: 'var(--color-paper)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: 980,
            margin: '0 auto',
            padding: '12px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)', letterSpacing: '0.1em' }}>
              REF: LW-RAD-2026
            </span>
            <span className="stamp">✓ COMPLETE</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="btn-paper"
              onClick={() => setShowBriefModal(true)}
              style={{ fontSize: 11, padding: '6px 14px' }}
            >
              Negotiation Brief
            </button>
            <button
              className="btn-paper"
              onClick={handlePrint}
              style={{ fontSize: 11, padding: '6px 14px' }}
            >
              Print Radiograph
            </button>
            <button
              className="btn-signal"
              onClick={() => dispatch({ type: 'TOGGLE_AI_ADVISOR' })}
              style={{ fontSize: 11, padding: '6px 14px' }}
            >
              Ask AI Advisor ⌖
            </button>
          </div>
        </div>
      </header>

      {/* ── Asymmetric Hero Section ── */}
      <section style={{ padding: '48px 0 36px' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 24, alignItems: 'start', marginBottom: 28 }}>
            <div>
              <p className="label-xs mb-2">LOAN DIAGNOSTIC REPORT</p>
              <h1
                style={{
                  fontFamily: 'Fraunces, serif',
                  fontSize: 'clamp(28px, 4.5vw, 44px)',
                  fontWeight: 600,
                  color: 'var(--color-ink)',
                  lineHeight: 1.15,
                  letterSpacing: '-0.01em',
                }}
              >
                Financial Radiograph
              </h1>
              <p style={{ marginTop: 6, fontSize: 14, color: 'var(--color-charcoal)' }}>
                Comparing {state.loans.length} loan structures against your financial profile.
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <p className="label-xs mb-1">FIT SCORE</p>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 36, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1 }}>
                {fitScoreObj.score}<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--color-charcoal)' }}>/100</span>
              </p>
              <span className="stamp stamp-signal" style={{ marginTop: 6 }}>
                {fitScoreObj.label}
              </span>
            </div>
          </div>

          {/* Lender switcher tabs */}
          {state.loans.length > 1 && (
            <LenderTabs
              loans={state.loans}
              selected={state.selectedLoanIndex}
              onSelect={(i) => {
                dispatch({ type: 'SET_SELECTED_LOAN', index: i });
                const aff = calculateAffordability(profile, state.loans[i].breakdown!.emi);
                dispatch({ type: 'SET_AFFORDABILITY', result: aff });
              }}
            />
          )}
        </div>
      </section>

      {/* ── Section 16: Loanly Fit Score Breakdown ── */}
      <Section id="fit-score">
        <LoanlyFitScore score={fitScoreObj.score} label={fitScoreObj.label} lenderName={selectedLoan.name} />
      </Section>

      {/* ── Section 10: True Cost — The Hero Result (Film Inset) ── */}
      <Section id="true-cost" dim>
        <TrueCostReceipt
          breakdown={breakdown}
          lenderName={selectedLoan.name}
        />
      </Section>

      {/* ── Section 11: Affordability — The Dial ── */}
      <Section id="affordability">
        <AffordabilityDial
          result={calculateAffordability(profile, breakdown.emi)}
        />
      </Section>

      {/* ── Section 2.A.2: Loan Health Check-up & Sparkline Drift ── */}
      <Section id="health-checkup" dim>
        <LoanHealthCheckup profile={profile} emi={breakdown.emi} />
      </Section>

      {/* ── Section 2.A.1: Amortization Radiograph (Ledger / Film Burn-down) ── */}
      <Section id="amortization" dim>
        <AmortizationRadiograph input={selectedLoan.input} lenderName={selectedLoan.name} />
      </Section>

      {/* ── Section 8: Hidden Cost & Red-Flag Detector ── */}
      <Section id="hidden-costs">
        <HiddenCostDetector flags={LENDER_RED_FLAG_LIBRARY.slice(0, 4)} />
      </Section>

      {/* ── Section 15: Loan Anatomy (Branching Ledger-Tree) ── */}
      <Section id="anatomy" dim>
        <LoanAnatomy breakdown={breakdown} />
      </Section>

      {/* ── Section 9 & 2.B.4: Multi-Lender Comparison & The Loupe ── */}
      {state.loans.length >= 2 && (
        <Section id="compare">
          <LoanComparison
            loans={state.loans}
            selectedIndex={state.selectedLoanIndex}
            onSelectLoan={(i) => {
              dispatch({ type: 'SET_SELECTED_LOAN', index: i });
              const aff = calculateAffordability(profile, state.loans[i].breakdown!.emi);
              dispatch({ type: 'SET_AFFORDABILITY', result: aff });
            }}
          />
        </Section>
      )}

      {/* ── Section 13: What-If Simulator — "Change one thing." ── */}
      <Section id="simulator" dim>
        <WhatIfSimulator
          baseInput={selectedLoan.input}
          profile={profile}
        />
      </Section>

      {/* ── Section 2.B.5: Balance-Transfer & Refinance Analyzer ── */}
      <Section id="refinance">
        <RefinanceAnalyzer />
      </Section>

      {/* ── Section 12: AI Recommendation ── */}
      <Section id="recommendation" dim>
        <AIRecommendation
          loans={state.loans}
          profile={profile}
        />
      </Section>

      {/* ── Section 7 & 24: Document Vault & Re-scan ── */}
      <Section id="documents">
        <div style={{ marginBottom: 20 }}>
          <p className="label-xs mb-1">DOCUMENT RADIOGRAPH VAULT</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Scan Another Document or Letter
          </h3>
        </div>
        <LoanScanner
          onComplete={(fields) => {
            const inp = {
              ...selectedLoan.input,
              annualRate: fields.interestRate,
              processingFee: fields.processingFee,
              tenureMonths: fields.tenure,
            };
            const bd = calculateLoanBreakdown(inp);
            const updated = [...state.loans];
            updated[state.selectedLoanIndex] = { ...selectedLoan, input: inp, breakdown: bd };
            dispatch({ type: 'SET_LOANS', loans: updated });
            const aff = calculateAffordability(profile, bd.emi);
            dispatch({ type: 'SET_AFFORDABILITY', result: aff });
          }}
        />
      </Section>

      {/* ── Negotiation Brief Modal ── */}
      <AnimatePresence>
        {showBriefModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(21,20,15,0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 100,
              padding: 24,
            }}
            onClick={() => setShowBriefModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'var(--color-paper)',
                border: '1px solid var(--color-hairline)',
                borderRadius: 'var(--radius-sm)',
                maxWidth: 620,
                width: '100%',
                padding: '32px',
                maxHeight: '90vh',
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
                <div>
                  <p className="label-xs mb-1">PRINTED VERDICT SCRIPT</p>
                  <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 24, fontWeight: 600 }}>
                    Lender Negotiation Brief
                  </h3>
                </div>
                <button
                  onClick={() => setShowBriefModal(false)}
                  style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', fontFamily: 'IBM Plex Mono' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ background: 'var(--color-paper-dim)', padding: '16px', borderLeft: '3px solid var(--color-signal)', marginBottom: 20 }}>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: 'var(--color-ink)' }}>
                  Active Loan: {selectedLoan.name} • {selectedLoan.input.annualRate}% p.a.
                </p>
                <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 4 }}>
                  Use these 4 specific talking points when speaking with your loan officer to avoid unnecessary charges.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13, lineHeight: 1.6 }}>
                <div>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-warn)' }}>
                    01. PROCESSING FEE WAIVER (SAVE ₹{breakdown.processingFee.toLocaleString('en-IN')})
                  </p>
                  <p style={{ fontStyle: 'italic', marginTop: 2, color: 'var(--color-ink)' }}>
                    "I am evaluating an offer from another institution with zero processing charges. Can you match this by waiving the processing fee or capping it?"
                  </p>
                </div>

                <div>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-warn)' }}>
                    02. ZERO FORECLOSURE ON FLOATING RATE
                  </p>
                  <p style={{ fontStyle: 'italic', marginTop: 2, color: 'var(--color-ink)' }}>
                    "Under RBI Master Directions, individual floating-rate retail loans cannot have prepayment or foreclosure fees. Please ensure this is 0% in my KFS."
                  </p>
                </div>

                <div>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-warn)' }}>
                    03. BUNDLED INSURANCE OPT-OUT
                  </p>
                  <p style={{ fontStyle: 'italic', marginTop: 2, color: 'var(--color-ink)' }}>
                    "I decline the bundled credit shield insurance policy and request disbursement of the net sanctioned principal. I have existing term life coverage."
                  </p>
                </div>

                <div>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, fontWeight: 600, color: 'var(--color-warn)' }}>
                    04. EXTERNAL BENCHMARK RESET PERIODICITY
                  </p>
                  <p style={{ fontStyle: 'italic', marginTop: 2, color: 'var(--color-ink)' }}>
                    "Please state the Repo Rate spread and 3-month reset calendar in writing on the sanction agreement."
                  </p>
                </div>
              </div>

              <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--color-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button className="btn-ink" onClick={handleCopyNegotiationBrief}>
                  {copiedBrief ? '✓ Copied to Clipboard' : 'Copy Negotiation Script'}
                </button>
                <span className="stamp">✓ READY</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Footer ── */}
      <footer style={{ background: 'var(--color-paper-dim)', borderTop: '1px solid var(--color-hairline)', padding: '48px 24px' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <p style={{ fontFamily: 'Fraunces, serif', fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>
              LoanWise
            </p>
            <p style={{ marginTop: 8, fontSize: 13, color: 'var(--color-charcoal)', fontStyle: 'italic', fontFamily: 'Fraunces, serif' }}>
              "This isn't an EMI calculator. This is an AI financial decision engine."
            </p>
            <p style={{ marginTop: 6, fontSize: 12, color: 'var(--color-charcoal)' }}>
              Every loan, exposed.
            </p>
          </div>
          <div style={{ maxWidth: 440 }}>
            <p style={{ fontSize: 12, color: 'var(--color-charcoal)', lineHeight: 1.75 }}>
              Your financial information is private. This prototype does not provide regulated financial advice. Scores shown are internal estimates — not official credit scores. LoanWise never requests bank passwords, UPI PIN, OTP, or card PIN.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
