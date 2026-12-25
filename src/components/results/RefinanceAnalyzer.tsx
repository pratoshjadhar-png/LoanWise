/**
 * RefinanceAnalyzer — Section 2.B.5
 * Evaluates whether a balance transfer / refinancing actually saves money
 * once switching costs, legal fees, and processing charges are deducted.
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { calculateRefinanceComparison, formatINR } from '../../engine/financialEngine';
import { MonoNumber } from '../ui/MonoNumber';

export function RefinanceAnalyzer() {
  const [balance, setBalance] = useState(400000);
  const [currentRate, setCurrentRate] = useState(13.5);
  const [remainingTenure, setRemainingTenure] = useState(36);
  const [newRate, setNewRate] = useState(10.5);
  const [switchingCost, setSwitchingCost] = useState(6500);
  const [existingRateType, setExistingRateType] = useState<'floating' | 'fixed'>('floating');

  const result = calculateRefinanceComparison({
    existingPrincipal: balance,
    existingRate: currentRate,
    remainingTenureMonths: remainingTenure,
    newRate,
    newTenureMonths: remainingTenure,
    switchingCosts: switchingCost,
  });

  return (
    <div style={{ background: 'var(--color-paper)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
        <div>
          <p className="label-xs mb-1">BALANCE TRANSFER ANALYZER</p>
          <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(20px, 3vw, 26px)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Is Refinancing Worth the Switching Costs?
          </h3>
        </div>
        <span
          className="stamp"
          style={{
            color: result.isViable ? '#5C7A52' : 'var(--color-warn)',
            borderColor: result.isViable ? 'rgba(92,122,82,0.3)' : 'rgba(181,84,31,0.3)',
          }}
        >
          {result.isViable ? '✓ REFINANCE VIABLE' : '⚠ MARGINAL BENEFIT'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Sliders / Inputs */}
        <div>
          {/* Remaining Balance */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-xs">OUTSTANDING LOAN BALANCE</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 600 }}>{formatINR(balance)}</span>
            </div>
            <input
              type="range"
              min={100000}
              max={2500000}
              step={25000}
              value={balance}
              onChange={(e) => setBalance(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          {/* Current Rate vs New Rate */}
          <div className="grid grid-cols-2 gap-4" style={{ marginBottom: 20 }}>
            <div>
              <span className="label-xs">CURRENT RATE</span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
                <input
                  type="number"
                  step="0.1"
                  value={currentRate}
                  onChange={(e) => setCurrentRate(Number(e.target.value))}
                  style={{
                    width: '100%',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 16,
                    fontWeight: 600,
                    padding: '6px 8px',
                    border: '1px solid var(--color-hairline)',
                    background: 'var(--color-paper-dim)',
                  }}
                />
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <span className="label-xs">EXISTING LOAN RATE TYPE</span>
              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button
                  onClick={() => setExistingRateType('floating')}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    border: `2px solid ${existingRateType === 'floating' ? 'var(--color-ink)' : 'var(--color-hairline)'}`,
                    borderRadius: 'var(--radius-sm)',
                    background: existingRateType === 'floating' ? 'var(--color-paper-dim)' : 'transparent',
                    cursor: 'pointer',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--color-ink)',
                  }}
                >
                  Floating ({existingRateType === 'floating' ? '0% foreclosure' : 'floating'})
                </button>
                <button
                  onClick={() => setExistingRateType('fixed')}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    border: `2px solid ${existingRateType === 'fixed' ? 'var(--color-ink)' : 'var(--color-hairline)'}`,
                    borderRadius: 'var(--radius-sm)',
                    background: existingRateType === 'fixed' ? 'var(--color-paper-dim)' : 'transparent',
                    cursor: 'pointer',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--color-ink)',
                  }}
                >
                  Fixed ({existingRateType === 'fixed' ? 'KFS-disclosed fee' : 'fixed'})
                </button>
              </div>
            </div>
            <div>
              <span className="label-xs">NEW OFFER RATE</span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
                <input
                  type="number"
                  step="0.1"
                  value={newRate}
                  onChange={(e) => setNewRate(Number(e.target.value))}
                  style={{
                    width: '100%',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: 16,
                    fontWeight: 600,
                    padding: '6px 8px',
                    border: '1px solid var(--color-hairline)',
                    background: 'var(--color-paper-dim)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Remaining Tenure */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-xs">REMAINING TENURE</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600 }}>
                {remainingTenure} months ({(remainingTenure / 12).toFixed(1)} yrs)
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={84}
              step={6}
              value={remainingTenure}
              onChange={(e) => setRemainingTenure(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          {/* Switching Costs */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-xs">SWITCHING CHARGES (PROCESSING + LEGAL + GST)</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600 }}>{formatINR(switchingCost)}</span>
            </div>
            <input
              type="range"
              min={1000}
              max={25000}
              step={500}
              value={switchingCost}
              onChange={(e) => setSwitchingCost(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        {/* Results Ledger */}
        <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', padding: '20px 24px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid var(--color-hairline)' }}>
            <span className="label-xs">CURRENT MONTHLY EMI</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 500 }}>
              <MonoNumber value={result.currentMonthlyEMI} formatINR duration={400} />
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--color-hairline)' }}>
            <span className="label-xs">NEW MONTHLY EMI</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 600, color: '#5C7A52' }}>
              <MonoNumber value={result.newMonthlyEMI} formatINR duration={400} />
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--color-hairline)' }}>
            <span className="label-xs">GROSS INTEREST SAVED</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 16, fontWeight: 500 }}>
              <MonoNumber value={result.grossInterestSaved} formatINR duration={400} />
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '2px solid var(--color-ink)' }}>
            <span className="label-xs">NET LIFETIME SAVINGS (AFTER FEES)</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 20, fontWeight: 600, color: result.netLifetimeSavings > 0 ? '#5C7A52' : 'var(--color-critical)' }}>
              <MonoNumber value={result.netLifetimeSavings} formatINR duration={400} />
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--color-hairline)' }}>
            <span className="label-xs">BREAK-EVEN TIME</span>
            <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600 }}>
              {result.breakEvenMonths} month{result.breakEvenMonths !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Verdict Box */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              marginTop: 16,
              padding: '12px 14px',
              borderLeft: `2px solid ${result.isViable ? '#5C7A52' : 'var(--color-warn)'}`,
              background: result.isViable ? 'rgba(92,122,82,0.06)' : 'rgba(181,84,31,0.06)',
            }}
          >
            <p style={{ fontSize: 13, color: 'var(--color-ink)', lineHeight: 1.6 }}>
              {result.recommendation}
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
