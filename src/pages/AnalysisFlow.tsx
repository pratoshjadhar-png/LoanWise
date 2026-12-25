/**
 * AnalysisFlow — Section 5, 6, 7:
 * Step 1: Your Financial Profile (Conversational multi-step flow + live affordability preview)
 * Step 2: Loan Details (Segmented control: Upload document / Enter manually)
 * Includes unattended 30-second Demo Mode sequence.
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { calculateAffordability, calculateLoanBreakdown, calculateLoanlyFitScore } from '../engine/financialEngine';
import { DEMO_LENDERS } from '../engine/demoData';
import { LoanScanner } from '../components/scanner/LoanScanner';
import type { LoanEntry } from '../store/storeTypes';
import type { UserProfile, LoanInput } from '../engine/financialEngine';
import type { ExtractedLoanFields } from '../ai/aiLayer';

const PROFILE_QUESTIONS = [
  { id: 'income',      label: 'Monthly income',             type: 'number', hint: 'Your take-home salary each month', unit: '₹', placeholder: '55000' },
  { id: 'existingEMI', label: 'Existing EMIs per month',    type: 'number', hint: 'Total of all current loan payments', unit: '₹', placeholder: '8000' },
  { id: 'expenses',    label: 'Essential monthly expenses', type: 'number', hint: 'Rent, groceries, utilities', unit: '₹', placeholder: '25000' },
  { id: 'savings',     label: 'Monthly savings',            type: 'number', hint: 'Amount you currently set aside', unit: '₹', placeholder: '5000' },
  { id: 'employment',  label: 'Employment type',            type: 'select', options: ['salaried', 'self-employed', 'freelancer', 'business-owner'], hint: 'Affects risk assessment' },
  { id: 'principal',   label: 'Loan amount required',       type: 'number', hint: 'The amount you want to borrow', unit: '₹', placeholder: '500000' },
  { id: 'purpose',     label: 'Loan purpose',               type: 'select', options: ['Home Renovation', 'Vehicle', 'Education', 'Medical', 'Business', 'Personal'], hint: 'Used for recommendation' },
  { id: 'tenure',      label: 'Preferred tenure',           type: 'select', options: ['12 months', '24 months', '36 months', '48 months', '60 months'], hint: 'You can adjust this in the simulator' },
] as const;

export function AnalysisFlow() {
  const { state, dispatch } = useAppStore();
  const navigate = useNavigate();

  // Stage: 1 = Financial Profile, 2 = Loan Offer / Document Scan
  const [stage, setStage] = useState<1 | 2>(1);
  const [profileStep, setProfileStep] = useState(0);
  const [profileValues, setProfileValues] = useState<Record<string, string>>({});
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

  const currentQ = PROFILE_QUESTIONS[profileStep];
  const progress = stage === 1 ? (profileStep / PROFILE_QUESTIONS.length) * 0.5 : 0.75;

  // Demo mode auto-advance sequence (Section 25)
  useEffect(() => {
    if (!state.isDemoMode) return;
    const demos: Record<string, string> = {
      income: '55000',
      existingEMI: '8000',
      expenses: '25000',
      savings: '5000',
      employment: 'salaried',
      principal: '500000',
      purpose: 'Home Renovation',
      tenure: '36 months',
    };

    let i = 0;
    const advanceProfile = () => {
      if (i >= PROFILE_QUESTIONS.length) {
        setProfileValues(demos);
        setStage(2);
        return;
      }
      const q = PROFILE_QUESTIONS[i];
      setProfileStep(i);
      setInputVal(demos[q.id] || '');
      i++;
      setTimeout(advanceProfile, 280);
    };

    const timer = setTimeout(advanceProfile, 300);
    return () => clearTimeout(timer);
  }, [state.isDemoMode]);

  const handleNextProfile = () => {
    const val = inputVal.trim();
    if (!val) return;
    const updated = { ...profileValues, [currentQ.id]: val };
    setProfileValues(updated);
    setInputVal('');

    if (profileStep < PROFILE_QUESTIONS.length - 1) {
      setProfileStep((s) => s + 1);
    } else {
      setStage(2);
    }
  };

  const handleFinalize = (extractedFields?: ExtractedLoanFields) => {
    const profile: UserProfile = {
      monthlyIncome: Number(profileValues.income || 55000),
      existingEMI: Number(profileValues.existingEMI || 8000),
      monthlyExpenses: Number(profileValues.expenses || 25000),
      monthlySavings: Number(profileValues.savings || 5000),
      employmentType: (profileValues.employment as UserProfile['employmentType']) || 'salaried',
      loanPurpose: profileValues.purpose || 'Home Renovation',
    };

    dispatch({ type: 'SET_PROFILE', profile });

    const principal = Number(profileValues.principal || 500000);

    const loanEntries: LoanEntry[] = DEMO_LENDERS.map((lender, idx) => {
      const isFirst = idx === 0;
      const inp: LoanInput = {
        ...lender.input,
        principal,
        annualRate: isFirst && extractedFields ? extractedFields.interestRate : lender.input.annualRate,
        processingFee: isFirst && extractedFields ? extractedFields.processingFee : lender.input.processingFee,
        tenureMonths: isFirst && extractedFields ? extractedFields.tenure : lender.input.tenureMonths,
      };
      const breakdown = calculateLoanBreakdown(inp);
      return { id: lender.id, name: lender.name, input: inp, breakdown };
    });

    const allBreakdowns = loanEntries.map((l) => l.breakdown!);
    const withFit = loanEntries.map((l) => {
      const fit = calculateLoanlyFitScore(l.breakdown!, profile, allBreakdowns, l.input);
      return { ...l, fitScore: fit.score, fitLabel: fit.label };
    });

    dispatch({ type: 'SET_LOANS', loans: withFit });
    const aff = calculateAffordability(profile, withFit[0].breakdown!.emi);
    dispatch({ type: 'SET_AFFORDABILITY', result: aff });

    navigate('/results');
  };

  // Live affordability preview for Step 1
  const income = Number(profileValues.income || 0);
  const existingEMI = Number(profileValues.existingEMI || 0);
  const expenses = Number(profileValues.expenses || 0);
  const roughEMI = income > 0 ? income * 0.35 : 0;
  const affPreview = income > 0 ? calculateAffordability(
    { monthlyIncome: income, existingEMI, monthlyExpenses: expenses, monthlySavings: 0, employmentType: 'salaried', loanPurpose: '' },
    roughEMI
  ) : null;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-paper)', paddingTop: 52, paddingBottom: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      {/* Progress hairline */}
      <div style={{ position: 'fixed', top: 52, left: 0, right: 0, height: 1, background: 'var(--color-hairline)', zIndex: 30 }}>
        <motion.div
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, background: 'var(--color-signal)' }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div style={{ width: '100%', maxWidth: 600, padding: '0 24px' }}>
        {/* Navigation / Step indicator */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span className="label-xs" style={{ color: stage === 1 ? 'var(--color-ink)' : 'var(--color-charcoal)' }}>
              01 YOUR FINANCES {stage === 2 && '✓'}
            </span>
            <span style={{ color: 'var(--color-hairline)' }}>/</span>
            <span className="label-xs" style={{ color: stage === 2 ? 'var(--color-ink)' : 'var(--color-charcoal)' }}>
              02 LOAN OFFER & SCAN
            </span>
          </div>
          {state.isDemoMode && (
            <span className="stamp stamp-signal">⚡ Demo Running</span>
          )}
        </div>

        {stage === 1 ? (
          <div>
            {/* Completed steps history preview */}
            {profileStep > 0 && (
              <div style={{ marginBottom: 20 }}>
                {PROFILE_QUESTIONS.slice(0, profileStep).map((q) => (
                  <div key={q.id} className="ledger-row" style={{ opacity: 0.45, padding: '6px 0' }}>
                    <span className="ledger-label">{q.label}</span>
                    <span className="ledger-value">{profileValues[q.id] || '—'}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Current Question */}
            <AnimatePresence mode="wait">
              <motion.div
                key={profileStep}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="label-xs mb-2">
                  {String(profileStep + 1).padStart(2, '0')} OF {PROFILE_QUESTIONS.length}
                </p>
                <h2 style={{
                  fontFamily: 'Fraunces, serif',
                  fontSize: 'clamp(24px, 4vw, 36px)',
                  fontWeight: 600,
                  marginBottom: 20,
                  lineHeight: 1.2,
                  color: 'var(--color-ink)',
                }}>
                  {currentQ.label}
                </h2>

                {currentQ.type === 'number' && (
                  <div style={{ display: 'flex', alignItems: 'center', borderBottom: '2px solid var(--color-ink)', paddingBottom: 6 }}>
                    {currentQ.unit && (
                      <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 32, color: 'var(--color-charcoal)', marginRight: 6 }}>
                        {currentQ.unit}
                      </span>
                    )}
                    <input
                      ref={inputRef as React.RefObject<HTMLInputElement>}
                      type="number"
                      autoFocus
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleNextProfile(); }}
                      placeholder={currentQ.placeholder}
                      style={{
                        flex: 1, background: 'none', border: 'none', outline: 'none',
                        fontFamily: 'IBM Plex Mono', fontSize: 36, fontWeight: 600,
                        color: 'var(--color-ink)', width: '100%',
                      }}
                    />
                  </div>
                )}

                {currentQ.type === 'select' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    {(currentQ as any).options?.map((opt: string) => (
                      <button
                        key={opt}
                        onClick={() => setInputVal(opt)}
                        style={{
                          padding: '10px 18px',
                          background: inputVal === opt ? 'var(--color-ink)' : 'var(--color-paper)',
                          color: inputVal === opt ? 'var(--color-paper)' : 'var(--color-ink)',
                          border: '1px solid var(--color-hairline)',
                          borderRadius: 'var(--radius-sm)',
                          fontFamily: 'IBM Plex Mono',
                          fontSize: 13,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                <p style={{ fontSize: 13, color: 'var(--color-charcoal)', marginTop: 12, marginBottom: 28 }}>
                  {currentQ.hint} — <em style={{ fontFamily: 'Fraunces, serif' }}>We'll use this only to understand affordability.</em>
                </p>

                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <button className="btn-ink" onClick={handleNextProfile} disabled={!inputVal.trim()}>
                    {profileStep < PROFILE_QUESTIONS.length - 1 ? 'Continue →' : 'Move to Loan Offer →'}
                  </button>
                  {profileStep > 0 && (
                    <button
                      className="btn-ghost"
                      onClick={() => {
                        setProfileStep((s) => s - 1);
                        setInputVal(profileValues[PROFILE_QUESTIONS[profileStep - 1].id] || '');
                      }}
                    >
                      ← Back
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Live affordability preview bar */}
            {affPreview && profileStep >= 2 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: 44 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="label-xs">Estimated affordability</span>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                    {affPreview.label}
                  </span>
                </div>
                <div style={{ height: 2, background: 'var(--color-hairline)', overflow: 'hidden' }}>
                  <motion.div
                    style={{
                      height: '100%',
                      background: affPreview.label === 'COMFORTABLE' ? '#5C7A52' : affPreview.label === 'MANAGEABLE' ? '#8A8070' : '#B5541F',
                    }}
                    animate={{ width: `${affPreview.score}%` }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <p style={{ fontSize: 11, color: 'var(--color-charcoal)', marginTop: 6 }}>
                  Live preview — updates as you complete each field
                </p>
              </motion.div>
            )}
          </div>
        ) : (
          /* Stage 2: Loan Details & Document Scanner */
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <div style={{ marginBottom: 20 }}>
              <p className="label-xs mb-1">STEP 2 OF 2</p>
              <h2 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: 600, color: 'var(--color-ink)' }}>
                Scan or enter your loan offer
              </h2>
              <p style={{ fontSize: 14, color: 'var(--color-charcoal)', marginTop: 6 }}>
                LoanWise extracts terms from sanction letters and agreement PDFs with zero data leakage.
              </p>
            </div>

            <LoanScanner
              autoRunDemo={state.isDemoMode}
              onComplete={(extracted) => handleFinalize(extracted)}
            />

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn-ghost" onClick={() => setStage(1)}>
                ← Back to Financial Profile
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
