/**
 * LoanDirectoryPage — Section 4, Section 9, Section 14: Market Reference
 * All 10 loan categories with [H]/[M]/[L] confidence badges, official sources,
 * "Data not available" for unresearched categories, stale pre-hike markers,
 * and Coverage Matrix tab. Includes "Send to Compare" action.
 */

import { useState, useRef } from 'react';
import { MARKET_PRODUCTS, LOAN_CATEGORIES, MACRO_SNAPSHOT_DEC_2026, BENCHMARK_SNAPSHOTS, UNVERIFIED_GAPS_REPORT } from '../data/marketReference';
import { useAppStore } from '../store/appStore';
import type { MarketLoanProduct, ConfidenceLevel, VerificationStatus } from '../data/marketReference';
import type { LoanEntry } from '../store/storeTypes';
import { calculateLoanBreakdown } from '../engine/financialEngine';
import type { LoanInput } from '../engine/financialEngine';

const CONFIDENCE_BADGE: Record<ConfidenceLevel, string> = {
  H: 'bg-green-100 text-green-900',
  M: 'bg-amber-100 text-amber-900',
  L: 'bg-red-100 text-red-900',
};

const CONFIDENCE_LABEL: Record<ConfidenceLevel, string> = {
  H: 'Official / multiple sources',
  M: 'Aggregator / partial agreement',
  L: 'Single source / conflicting / stale',
};

const STATUS_BADGE: Record<VerificationStatus, { label: string; style: string }> = {
  verified: { label: 'Verified', style: 'border-green-500 text-green-900 bg-green-50' },
  partial: { label: 'Partial', style: 'border-amber-500 text-amber-900 bg-amber-50' },
  conflict: { label: 'Conflict', style: 'border-red-500 text-red-900 bg-red-50' },
  stale: { label: 'Stale', style: 'border-orange-500 text-orange-900 bg-orange-50' },
  no_data: { label: 'Data not available', style: 'border-gray-500 text-gray-900 bg-gray-100' },
};

type Tab = 'rates' | 'macro' | 'coverage';

export function LoanDirectoryPage() {
  const { dispatch } = useAppStore();
  const [activeTab, setActiveTab] = useState<Tab>('rates');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'rate_asc' | 'rate_desc' | 'bank'>('rate_asc');
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceLevel | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'all'>('all');
  const [selectedLoans, setSelectedLoans] = useState<LoanEntry[]>([]);
  const idRef = useRef(0);
  const newIdRef = () => ++idRef.current;

  // Map market products to LoanEntry for "Send to Compare"
  const handleSendToCompare = (product: MarketLoanProduct) => {
    if (!product.rateMinPct) return;
    const inp: LoanInput = {
      principal: product.minAmount ?? 500000,
      annualRate: product.rateMinPct,
      tenureMonths: product.minTenureMonths ?? 36,
      processingFee: product.processingFeeMin ?? 0,
      gst: 0,
      rateType: product.rateType,
      disclosedInKfs: true,
      borrowerType: 'individual_non_business',
      product: 'personal',
    };
    const breakdown = calculateLoanBreakdown(inp);
    const entry: LoanEntry = {
      id: `DIRECTORY-${product.id}-${newIdRef()}`,
      name: `${product.bank} — ${product.productName}`,
      input: inp,
      breakdown,
      fitScore: 0,
    };
    setSelectedLoans((prev) => {
      const already = prev.some((l) => l.id === entry.id);
      return already ? prev : [...prev, entry].slice(-4);
    });
    dispatch({
      type: 'SAVE_COMPARISON',
      item: {
        id: `COMP-${++idRef.current}`,
        title: `${product.bank} vs existing`,
        createdAt: new Date().toISOString().slice(0, 10),
        lenderNames: [product.bank],
        bestLender: product.bank,
        lowestTrueCost: breakdown.trueCost,
      },
    });
  };

  const filteredProducts = MARKET_PRODUCTS.filter((p) => {
    if (selectedCategory && p.category !== selectedCategory) return false;
    if (confidenceFilter !== 'all' && p.confidence !== confidenceFilter) return false;
    if (statusFilter !== 'all' && p.verificationStatus !== statusFilter) return false;
    return true;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortOrder === 'bank') return a.bank.localeCompare(b.bank);
    const ar = a.rateMinPct ?? 999;
    const br = b.rateMinPct ?? 999;
    return sortOrder === 'rate_asc' ? ar - br : br - ar;
  });

  const categoriesWithNoData = LOAN_CATEGORIES.filter((c) => c.coverageStatus === 'no_data');

  return (
    <div style={{ background: 'var(--color-paper)', minHeight: '100vh', paddingTop: 56 }}>
      {/* Header */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', marginBottom: 32 }}>
        <p className="label-xs" style={{ letterSpacing: '0.1em' }}>MARKET REFERENCE</p>
        <h1 style={{ fontFamily: 'Fraunces, serif', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600, color: 'var(--color-ink)', marginTop: 4 }}>
          Verified Market Rate Directory
        </h1>
        <p style={{ marginTop: 6, fontSize: 13, color: 'var(--color-charcoal)' }}>
          Every rate carries an effective date, source, and confidence tag. Verify against each bank's own page and KFS before applying.
        </p>
      </div>

      {/* Macro Snapshot strip */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', marginBottom: 32 }}>
        <div style={{ background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px 24px' }}>
          <p className="label-xs mb-2" style={{ letterSpacing: '0.1em' }}>MACRO SNAPSHOT — DEC 2026</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            {MACRO_SNAPSHOT_DEC_2026.slice(0, 5).map((m) => (
              <div key={m.id}>
                <p style={{ fontSize: 10, color: 'var(--color-charcoal)', margin: 0 }}>{m.label}</p>
                <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 14, fontWeight: 600, color: 'var(--color-ink)', margin: 2 }}>{m.value}</p>
                <p style={{ fontSize: 10, color: 'var(--color-charcoal)', margin: 0 }}>Eff. {m.effectiveDate} · [{m.confidence}]</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, borderBottom: '1px solid var(--color-hairline)', marginBottom: 20, flexWrap: 'wrap' }}>
          {(['rates', 'macro', 'coverage'] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ paddingBottom: 10, borderBottom: activeTab === tab ? '2px solid var(--color-ink)' : 'none', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: activeTab === tab ? 'var(--color-ink)' : 'var(--color-charcoal)', textTransform: 'capitalize' }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* RATES TAB */}
      {activeTab === 'rates' && (
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          {/* Category filter chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <button
              onClick={() => setSelectedCategory(null)}
              style={{ background: selectedCategory === null ? 'var(--color-ink)' : 'var(--color-paper-dim)', color: selectedCategory === null ? 'var(--color-paper)' : 'var(--color-ink)', border: '1px solid var(--color-hairline)', padding: '6px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 11 }}
            >
              All categories
            </button>
            {LOAN_CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(selectedCategory === c.id ? null : c.id)}
                style={{ background: selectedCategory === c.id ? 'var(--color-ink)' : 'var(--color-paper-dim)', color: selectedCategory === c.id ? 'var(--color-paper)' : 'var(--color-ink)', border: '1px solid var(--color-hairline)', padding: '6px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 11 }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Filters: sort + confidence/status */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div>
              <label className="label-xs" style={{ display: 'block', marginBottom: 4 }}>SORT BY</label>
              <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)} style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, padding: '6px 10px', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)', color: 'var(--color-ink)' }}>
                <option value="rate_asc">Lowest rate first</option>
                <option value="rate_desc">Highest rate first</option>
                <option value="bank">Bank name (A–Z)</option>
              </select>
            </div>
            <div>
              <label className="label-xs" style={{ display: 'block', marginBottom: 4 }}>CONFIDENCE</label>
              <select value={confidenceFilter} onChange={(e) => setConfidenceFilter(e.target.value as ConfidenceLevel | 'all')} style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, padding: '6px 10px', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)', color: 'var(--color-ink)' }}>
                <option value="all">All</option>
                <option value="H">[H] Official</option>
                <option value="M">[M] Aggregator</option>
                <option value="L">[L] Unverified/conflicting</option>
              </select>
            </div>
            <div>
              <label className="label-xs" style={{ display: 'block', marginBottom: 4 }}>STATUS</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as VerificationStatus | 'all')} style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, padding: '6px 10px', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)', color: 'var(--color-ink)' }}>
                <option value="all">All</option>
                <option value="verified">Verified</option>
                <option value="partial">Partial</option>
                <option value="conflict">Conflict</option>
                <option value="stale">Stale (pre-hike)</option>
                <option value="no_data">No data</option>
              </select>
            </div>
          </div>

          {/* Rate table with mobile cards */}
          <div className="responsive-table-wrap" style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: 'var(--color-paper)' }}>
              <thead>
                <tr style={{ background: 'var(--color-paper-dim)', borderBottom: '2px solid var(--color-ink)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>BANK</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>CATEGORY</th>
                  <th style={{ textAlign: 'right', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>RATE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>TYPE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>EFFECTIVE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>STATUS</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>SOURCE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {sortedProducts.map((p) => {
                  const statusBadge = STATUS_BADGE[p.verificationStatus];
                  return (
                    <tr key={p.id} style={{ borderTop: '1px solid var(--color-hairline)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-ink)', margin: 0 }}>{p.bank}</p>
                        <p style={{ fontSize: 11, color: 'var(--color-charcoal)', margin: 0 }}>{p.productName}</p>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{p.categoryLabel}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        {p.rateMinPct === null ? (
                          <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-warn)' }}>Data not available</span>
                        ) : (
                          <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>{p.rateMinPct}%</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{p.rateType}</td>
                      <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>
                        {p.asOfDate}
                        {p.isPreHikeStale && <span style={{ display: 'block', color: 'var(--color-warn)', fontWeight: 600 }}>PRE-HIKE — likely stale</span>}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, padding: '3px 8px', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper-dim)', color: 'var(--color-ink)', ...statusBadge.style as any }}>
                          {statusBadge.label}
                        </span>
                        <span 
                          title={CONFIDENCE_LABEL[p.confidence]}
                          style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, marginLeft: 6, padding: '2px 4px', borderRadius: 2, ...CONFIDENCE_BADGE[p.confidence] as any }}
                        >
                          [{p.confidence}]
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 10, color: 'var(--color-charcoal)' }}>
                        <div>{p.sourceName}</div>
                        <div style={{ marginTop: 4 }}>{p.sourceUrl ? <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-ink)', textDecoration: 'underline' }}>{p.sourceUrl}</a> : 'No source URL'}</div>
                        <div style={{ marginTop: 2 }}>{p.notes ? <span style={{ color: 'var(--color-warn)' }}>{p.notes}</span> : null}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          onClick={() => handleSendToCompare(p)}
                          disabled={p.rateMinPct === null}
                          style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, padding: '6px 12px', border: '1px solid var(--color-ink)', borderRadius: 'var(--radius-sm)', cursor: p.rateMinPct === null ? 'not-allowed' : 'pointer', background: 'var(--color-ink)', color: 'var(--color-paper)' }}
                        >
                          {p.rateMinPct === null ? 'No rate' : 'Send to Compare'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {sortedProducts.length === 0 && (
              <div style={{ padding: '24px', textAlign: 'center', fontSize: 12, color: 'var(--color-charcoal)' }}>No products match the current filters.</div>
            )}
          </div>

          {/* Selected compare pills */}
          {selectedLoans.length > 0 && (
            <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="label-xs">SELECTED FOR COMPARE:</span>
              {selectedLoans.map((l) => (
                <span key={l.id} style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, background: 'var(--color-signal)', color: 'var(--color-signal-ink)', padding: '4px 10px', borderRadius: 'var(--radius-sm)' }}>{l.name}</span>
              ))}
              <button onClick={() => window.location.assign('/compare')} style={{ marginLeft: 8, background: 'var(--color-ink)', color: 'var(--color-paper)', border: 'none', padding: '6px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'IBM Plex Mono', fontSize: 11 }}>Open Compare Workspace →</button>
            </div>
          )}

          {/* Unresearched categories */}
          <div style={{ marginTop: 32 }}>
            <p className="label-xs mb-2" style={{ letterSpacing: '0.1em', color: 'var(--color-warn)' }}>UNVERIFIED CATEGORIES — DATA NOT AVAILABLE</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
              {categoriesWithNoData.map((c) => (
                <div key={c.id} style={{ border: '1px dashed var(--color-hairline)', padding: '16px 20px', borderRadius: 'var(--radius-sm)', background: 'var(--color-paper)' }}>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 4 }}>{c.label}</p>
                  <p style={{ fontSize: 11, color: 'var(--color-charcoal)', lineHeight: 1.5, margin: 0 }}>{c.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MACRO TAB */}
      {activeTab === 'macro' && (
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          <p className="label-xs mb-2" style={{ letterSpacing: '0.1em' }}>BENCHMARK SNAPSHOTS</p>
          <div className="responsive-table-wrap" style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-paper-dim)', borderBottom: '2px solid var(--color-ink)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>BANK</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>BENCHMARK</th>
                  <th style={{ textAlign: 'right', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>RATE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>EFF. FROM</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>STALE?</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>CONF.</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>NOTE</th>
                </tr>
              </thead>
              <tbody>
                {BENCHMARK_SNAPSHOTS.map((b) => (
                  <tr key={b.id} style={{ borderTop: '1px solid var(--color-hairline)' }}>
                    <td style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: 'var(--color-ink)' }}>{b.bank}</td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{b.benchmarkName}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      {b.valuePct === null ? <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: 'var(--color-warn)' }}>Data not available</span> : <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>{b.valuePct}%</span>}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{b.effectiveFrom}</td>
                    <td style={{ padding: '12px 16px' }}>{b.isPreHikeStale ? <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-warn)' }}>YES — pre-hike</span> : <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, color: '#5C7A52' }}>No</span>}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: b.confidence === 'H' ? '#5C7A52' : b.confidence === 'M' ? '#B5541F' : 'var(--color-warn)' }}>[{b.confidence}]</span></td>
                    <td style={{ padding: '12px 16px', fontSize: 10, color: 'var(--color-charcoal)', lineHeight: 1.5 }}>{b.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COVERAGE TAB */}
      {activeTab === 'coverage' && (
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          <p className="label-xs mb-2" style={{ letterSpacing: '0.1em' }}>COVERAGE MATRIX</p>
          <div className="responsive-table-wrap" style={{ border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-paper-dim)', borderBottom: '2px solid var(--color-ink)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>CATEGORY</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>PHASE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>COVERAGE</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>RATE BAND</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>COLLATERAL</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: 'var(--color-charcoal)' }}>DESCRIPTION</th>
                </tr>
              </thead>
              <tbody>
                {LOAN_CATEGORIES.map((c) => (
                  <tr key={c.id} style={{ borderTop: '1px solid var(--color-hairline)' }}>
                    <td style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: 'var(--color-ink)' }}>{c.label}</td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{c.phase}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, padding: '3px 8px', border: '1px solid', borderRadius: 'var(--radius-sm)', color: c.coverageStatus === 'active' ? '#5C7A52' : c.coverageStatus === 'partial' ? '#B5541F' : 'var(--color-warn)' }}>{c.coverageStatus}</span>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{c.typicalRateBand}</td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)' }}>{c.collateralRequired ? 'Yes' : 'No'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: 'var(--color-charcoal)', lineHeight: 1.5 }}>{c.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 24, background: 'var(--color-paper-dim)', border: '1px solid var(--color-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px 24px' }}>
            <p className="label-xs mb-2" style={{ letterSpacing: '0.1em' }}>UNVERIFIED GAPS REPORT</p>
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 11.5, color: 'var(--color-charcoal)', lineHeight: 1.7 }}>
              {UNVERIFIED_GAPS_REPORT.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
