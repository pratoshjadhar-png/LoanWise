/**
 * AIAdvisor — Paper slide-out panel from right edge. NOT film surface.
 * "Advisory log" label. Crosshair glyph marks AI responses.
 * Trained for Indian retail lending, RBI directives, prepayment math, and fee negotiation.
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles } from 'lucide-react';
import { aiService } from '../../ai/aiLayer';
import { useAppStore } from '../../store/appStore';
import type { AdvisorContext } from '../../ai/aiLayer';
import { LoanlyMark } from '../ui/LoanlyLogo';

interface Message {
  role: 'user' | 'advisor';
  text: string;
}

const CATEGORIZED_TOPICS = [
  {
    category: 'TACTICAL STRATEGY & SAVINGS',
    questions: [
      'What is the Flat vs Reducing Rate trap?',
      'How do I negotiate processing fees with the bank?',
      'Should I prepay the loan or invest in mutual funds?',
      'How much interest do I save with 1 extra EMI per year?',
    ],
  },
  {
    category: 'RBI RULES & REGULATORY CHECKS',
    questions: [
      'What are RBI rules on foreclosure and KFS statements?',
      'Is loan insurance really mandatory to get approval?',
      'What are the RBI rules on returning property documents?',
      'Can I claim tax deductions on this loan (80C / 24b / 80E)?',
    ],
  },
  {
    category: 'CREDIT HYGIENE & REFINANCING',
    questions: [
      'When is a balance transfer worth the switching costs?',
      'How do I improve my CIBIL score to 750+?',
      'How does an Overdraft / MaxGain Home Loan work?',
    ],
  },
];

export function AIAdvisor() {
  const { state, dispatch } = useAppStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isOpen = state.aiAdvisorOpen;
  const selectedLoan = state.loans[state.selectedLoanIndex];

  const context: AdvisorContext = {
    profile: state.profile ?? {
      monthlyIncome: 55000,
      existingEMI: 8000,
      monthlyExpenses: 25000,
      monthlySavings: 5000,
      employmentType: 'salaried',
      loanPurpose: 'General',
    },
    selectedLoanBreakdown: selectedLoan?.breakdown,
    affordabilityScore: state.affordability?.score,
    affordabilityLabel: state.affordability?.label,
  };

  // Greeting on first open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          role: 'advisor',
          text: `Advisory log active.\n\nI have your full financial profile loaded — ${selectedLoan?.name ?? 'your loan offer'}, true cost breakdown, and affordability assessment. I can analyze clauses, calculate prepayment savings, draft fee negotiation scripts, or explain RBI consumer rules. Ask me anything below.`,
        },
      ]);
    }
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 350);
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, loading]);

  const ask = async (q: string) => {
    if (!q.trim() || loading) return;
    const userQ = q.trim();
    setMessages((p) => [...p, { role: 'user', text: userQ }]);
    setInput('');
    setLoading(true);
    try {
      const ans = await aiService.answerAdvisorQuestion(userQ, context);
      setMessages((p) => [...p, { role: 'advisor', text: ans }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Edge tab */}
      <button
        onClick={() => dispatch({ type: 'TOGGLE_AI_ADVISOR' })}
        aria-label="Toggle Advisory Log"
        style={{
          position: 'fixed',
          right: isOpen ? 'min(420px, 100vw)' : 0,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 80,
          background: 'var(--color-paper)',
          border: '1px solid var(--color-hairline)',
          borderRight: 'none',
          padding: '14px 8px',
          cursor: 'pointer',
          transition: 'right 0.45s cubic-bezier(0.16,1,0.3,1), background-color 0.2s',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          boxShadow: '-4px 0 16px rgba(21,20,15,0.06)',
        }}
      >
        <LoanlyMark size={14} />
        <span
          style={{
            fontFamily: 'IBM Plex Mono',
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: '0.12em',
            color: 'var(--color-charcoal)',
            writingMode: 'vertical-rl',
            textOrientation: 'mixed',
            transform: 'rotate(180deg)',
            textTransform: 'uppercase',
          }}
        >
          {isOpen ? 'Close' : 'AI Advisory Log'}
        </span>
      </button>

      {/* Panel — PAPER surface */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: 440 }}
            animate={{ x: 0 }}
            exit={{ x: 440 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'fixed',
              right: 0,
              top: 0,
              bottom: 0,
              width: 'min(420px, 100vw)',
              maxWidth: '100vw',
              background: 'var(--color-paper)',
              borderLeft: '1px solid var(--color-hairline)',
              zIndex: 79,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-16px 0 48px rgba(21,20,15,0.1)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--color-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--color-paper-dim)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <LoanlyMark size={18} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
                      AI Advisory Log
                    </p>
                    <span className="stamp stamp-signal" style={{ padding: '1px 5px', fontSize: 9 }}>
                      LIVE
                    </span>
                  </div>
                  <p className="label-xs" style={{ color: 'var(--color-charcoal)', marginTop: 2 }}>
                    Trained on RBI norms & True Cost math
                  </p>
                </div>
              </div>
              <button
                onClick={() => dispatch({ type: 'TOGGLE_AI_ADVISOR' })}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-charcoal)',
                  padding: 6,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Context bar */}
            <div
              style={{
                padding: '8px 20px',
                background: 'var(--color-paper)',
                borderBottom: '1px solid var(--color-hairline)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>
                Target: <strong>{selectedLoan?.name || 'Active Loan'}</strong>
              </span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: '#5C7A52' }}>
                Affordability: <strong>{state.affordability?.label || 'ANALYZED'}</strong>
              </span>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              {messages.map((msg, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start',
                    justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  }}
                >
                  {msg.role === 'advisor' && (
                    <div style={{ flexShrink: 0, marginTop: 4 }}>
                      <LoanlyMark size={14} />
                    </div>
                  )}
                  <div
                    style={{
                      maxWidth: '86%',
                      padding: '12px 15px',
                      background: msg.role === 'user' ? 'var(--color-paper-dim)' : 'var(--color-paper)',
                      border: `1px solid ${msg.role === 'user' ? 'var(--color-ink)' : 'var(--color-hairline)'}`,
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 13,
                      lineHeight: 1.7,
                      color: 'var(--color-ink)',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div style={{ display: 'flex', gap: 6, padding: '8px 0', alignItems: 'center' }}>
                  <LoanlyMark size={14} />
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: 'var(--color-charcoal)' }}>
                    Analyzing loan parameters...
                  </span>
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      style={{ width: 3, height: 3, background: 'var(--color-charcoal)', borderRadius: '50%' }}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.16 }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Suggested categorized questions */}
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--color-hairline)',
                background: 'var(--color-paper-dim)',
                maxHeight: 170,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={11} color="var(--color-charcoal)" />
                <span className="label-xs" style={{ color: 'var(--color-charcoal)', fontSize: 10 }}>
                  SUGGESTED ADVISORY INQUIRIES
                </span>
              </div>
              {CATEGORIZED_TOPICS.flatMap((c) => c.questions).map((q) => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  style={{
                    textAlign: 'left',
                    background: 'var(--color-paper)',
                    border: '1px solid var(--color-hairline)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: 12,
                    color: 'var(--color-ink)',
                    padding: '6px 10px',
                    transition: 'all 0.15s cubic-bezier(0.16,1,0.3,1)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--color-ink)';
                    e.currentTarget.style.background = '#FFFFFF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--color-hairline)';
                    e.currentTarget.style.background = 'var(--color-paper)';
                  }}
                >
                  → {q}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--color-hairline)',
                display: 'flex',
                gap: 8,
                background: 'var(--color-paper)',
              }}
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') ask(input);
                }}
                placeholder="Ask about interest, tax, RBI rules, prepayment..."
                style={{
                  flex: 1,
                  background: 'var(--color-paper-dim)',
                  border: '1px solid var(--color-hairline)',
                  padding: '9px 12px',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  color: 'var(--color-ink)',
                  outline: 'none',
                  borderRadius: 'var(--radius-sm)',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-ink)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-hairline)';
                }}
              />
              <button
                className="btn-ink"
                onClick={() => ask(input)}
                disabled={!input.trim() || loading}
                style={{
                  padding: '9px 14px',
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  opacity: !input.trim() || loading ? 0.4 : 1,
                }}
              >
                <span>Ask</span>
                <Send size={12} />
              </button>
            </div>

            <p
              style={{
                textAlign: 'center',
                padding: '6px 20px 10px',
                fontSize: 10,
                color: 'var(--color-charcoal)',
                letterSpacing: '0.03em',
                background: 'var(--color-paper)',
              }}
            >
              LoanWise AI provides decision intelligence, not regulated banking endorsement.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
