/**
 * ResultsDashboard — Section 17 & 18:
 * "GOOD MORNING / Your loan analysis is ready. / LOANLY FIT SCORE 91/100"
 * Asymmetric ledger layout.
 * Sections: Overview -> Loanly Fit Score -> True Cost (Film Inset) -> Affordability Dial
 *           -> Hidden Charges -> Loan Anatomy -> Comparison with Loupe -> What-If Simulator
 *           -> AI Recommendation -> Document Vault
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { TrueCostReceipt } from '../components/results/TrueCostReceipt';
import { AffordabilityDial } from '../components/results/AffordabilityDial';
import { LoanAnatomy } from '../components/results/LoanAnatomy';
import { LoanComparison } from '../components/results/LoanComparison';
import { WhatIfSimulator } from '../components/results/WhatIfSimulator';
import { AIRecommendation } from '../components/results/AIRecommendation';
import { LoanlyFitScore } from '../components/results/LoanlyFitScore';
import { HiddenCostDetector } from '../components/results/HiddenCostDetector';
import { LoanScanner } from '../components/scanner/LoanScanner';
import {
  calculateLoanBreakdown,
  calculateAffordability,
  calculateLoanlyFitScore,
} from '../engine/financialEngine';
import { DEMO_LENDERS, DEMO_PROFILE } from '../engine/demoData';
import { aiService } from '../ai/aiLayer';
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
                background: 'var(--color-signal)',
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
  const navigate = useNavigate();
  const [aiExplanation, setAiExplanation] = useState('');
  const [ready, setReady] = useState(false);

  // Initialize with demo data if visited directly
  useEffect(() => {
    if (state.loans.length === 0) {
      const profile = DEMO_PROFILE;
      dispatch({ type: 'SET_PROFILE', profile });

      const entries: LoanEntry[] = DEMO_LENDERS.map((lender) => {
        const breakdown = calculateLoanBreakdown(lender.input);
        return { id: lender.id, name: lender.name, input: lender.input, breakdown };
      });

      const allBD = entries.map((l) => l.breakdown!);
      const withFit = entries.map((l) => {
        const fit = calculateLoanlyFitScore(l.breakdown!, profile, allBD);
        return { ...l, fitScore: fit.score, fitLabel: fit.label };
      });

      dispatch({ type: 'SET_LOANS', loans: withFit });
      const aff = calculateAffordability(profile, withFit[0].breakdown!.emi);
      dispatch({ type: 'SET_AFFORDABILITY', result: aff });
    }
    setReady(true);
  }, []);

  const profile = state.profile ?? DEMO_PROFILE;
  const selectedLoan = state.loans[state.selectedLoanIndex] ?? state.loans[0];
  const breakdown = selectedLoan?.breakdown ?? calculateLoanBreakdown(DEMO_LENDERS[0].input);
  const affordability = state.affordability ?? calculateAffordability(profile, breakdown.emi);

  // AI explanation for active loan
  useEffect(() => {
    if (!ready || !breakdown) return;
    aiService.explainTrueCost(breakdown, profile).then(setAiExplanation);
  }, [ready, state.selectedLoanIndex, breakdown, profile]);

  if (!ready || !selectedLoan) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-paper)', paddingTop: 52 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 200, height: 1, background: 'var(--color-hairline)', margin: '0 auto 16px', position: 'relative', overflow: 'hidden' }}>
            <div className="scan-beam" />
          </div>
          <p className="label-xs" style={{ color: 'var(--color-charcoal)' }}>Loading diagnostic radiograph...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--color-paper)', paddingTop: 52 }}>
      {/* ── Section 17 Header: GOOD MORNING / Your loan analysis is ready ── */}
      <div id="overview" style={{ background: 'var(--color-paper-dim)', borderBottom: '1px solid var(--color-hairline)', padding: '36px 0 28px' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span className="label-xs" style={{ letterSpacing: '0.12em' }}>GOOD MORNING</span>
                <span className="stamp stamp-signal" style={{ fontSize: 9 }}>✓ Analysis Ready</span>
              </div>
              <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4.5vw, 44px)', fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.15 }}>
                Your loan analysis is ready.
              </h1>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, color: 'var(--color-charcoal)', marginTop: 8 }}>
                ₹{(profile.monthlyIncome / 1000).toFixed(0)}K monthly income · ₹{(breakdown.principal / 100000).toFixed(0)}L loan needed · {state.loans.length} lenders evaluated
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button
                onClick={() => dispatch({ type: 'TOGGLE_AI_ADVISOR' })}
                className="btn-ink"
                style={{ fontSize: 13, padding: '10px 20px' }}
              >
                Open Advisory Log →
              </button>
              <button
                onClick={() => navigate('/analyze')}
                className="btn-ghost"
                style={{ fontSize: 13 }}
              >
                New Diagnostic
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Asymmetric Top KPI Bar (Overview) ── */}
      <div style={{ background: 'var(--color-paper)', borderBottom: '1px solid var(--color-hairline)', padding: '20px 0' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 20 }}>
            <div style={{ borderRight: '1px solid var(--color-hairline)', paddingRight: 12 }}>
              <span className="label-xs">SELECTED LENDER</span>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)', marginTop: 4 }}>
                {selectedLoan.name}
              </p>
            </div>
            <div style={{ borderRight: '1px solid var(--color-hairline)', paddingRight: 12 }}>
              <span className="label-xs">MONTHLY EMI</span>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: 'var(--color-ink)', marginTop: 4 }}>
                ₹{breakdown.emi.toLocaleString('en-IN')}
              </p>
            </div>
            <div style={{ borderRight: '1px solid var(--color-hairline)', paddingRight: 12 }}>
              <span className="label-xs">TRUE COST</span>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: '#C6F135', background: 'var(--color-film)', display: 'inline-block', padding: '2px 8px', borderRadius: 2, marginTop: 4 }}>
                ₹{breakdown.trueCost.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <span className="label-xs">AFFORDABILITY</span>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 18, fontWeight: 600, color: affordability.label === 'COMFORTABLE' ? '#5C7A52' : '#B5541F', marginTop: 4 }}>
                {affordability.label}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sticky Lender Selector Tabs ── */}
      {state.loans.length > 1 && (
        <div id="my-loans" style={{ position: 'sticky', top: 52, zIndex: 40, background: 'var(--color-paper)', borderBottom: '1px solid var(--color-hairline)' }}>
          <div style={{ maxWidth: 980, margin: '0 auto', padding: '0 24px' }}>
            <LenderTabs
              loans={state.loans}
              selected={state.selectedLoanIndex}
              onSelect={(i) => {
                dispatch({ type: 'SET_SELECTED_LOAN', index: i });
                const aff = calculateAffordability(profile, state.loans[i].breakdown!.emi);
                dispatch({ type: 'SET_AFFORDABILITY', result: aff });
              }}
            />
          </div>
        </div>
      )}

      {/* ── Section 16 & 17: LOANLY Fit Score ── */}
      <Section>
        <LoanlyFitScore
          score={selectedLoan.fitScore ?? 91}
          label={selectedLoan.fitLabel ?? 'EXCELLENT FIT'}
          lenderName={selectedLoan.name}
        />
      </Section>

      {/* ── Section 10: True Cost — The Hero Result (Film Inset) ── */}
      <Section dim>
        <TrueCostReceipt
          breakdown={breakdown}
          lenderName={selectedLoan.name}
          aiExplanation={aiExplanation}
        />
      </Section>

      {/* ── Section 11: Affordability — The Dial ── */}
      <Section>
        <AffordabilityDial result={affordability} />
      </Section>

      {/* ── Section 8: Hidden Cost Detector ── */}
      <Section dim>
        <HiddenCostDetector />
      </Section>

      {/* ── Section 15: Loan Anatomy (Branching Ledger-Tree) ── */}
      <Section id="anatomy">
        <LoanAnatomy breakdown={breakdown} />
      </Section>

      {/* ── Section 9: Loan Comparison — The Loupe Screen ── */}
      {state.loans.length >= 2 && (
        <Section id="compare" dim>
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
      <Section id="simulator">
        <WhatIfSimulator
          baseInput={selectedLoan.input}
          profile={profile}
        />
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
