import { describe, it, expect } from 'vitest';
import {
  BENCHMARK_SNAPSHOTS,
  LOAN_CATEGORIES,
  MACRO_SNAPSHOT_DEC_2026,
  MARKET_PRODUCTS,
} from '../src/data/marketReference';

describe('Market Reference & Regulatory Data Integrity (Dec 2026)', () => {
  it('reflects Dec 2026 RBI 6.00% repo rate macro baseline', () => {
    const repo = MACRO_SNAPSHOT_DEC_2026.find((m) => m.id === 'MACRO-REPO');
    expect(repo).toBeDefined();
    expect(repo?.value).toContain('6.00%');
    expect(repo?.confidence).toBe('H');
  });

  it('covers all 10 loan categories and marks unresearched ones explicitly as no_data', () => {
    expect(LOAN_CATEGORIES.length).toBe(10);
    const unresearched = ['two_wheeler', 'business_msme', 'lap', 'las', 'agriculture'];
    for (const id of unresearched) {
      const cat = LOAN_CATEGORIES.find((c) => c.id === id);
      expect(cat).toBeDefined();
      expect(cat?.coverageStatus).toBe('no_data');
    }
  });

  it('stamps every market product and benchmark with date, source type, and H/M/L confidence', () => {
    for (const b of BENCHMARK_SNAPSHOTS) {
      expect(['H', 'M', 'L']).toContain(b.confidence);
      expect(b.effectiveFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (b.effectiveFrom < '2026-12-05') {
        expect(b.isPreHikeStale).toBe(true);
      }
    }

    for (const p of MARKET_PRODUCTS) {
      expect(['H', 'M', 'L']).toContain(p.confidence);
      expect(p.asOfDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.sourceName.length).toBeGreaterThan(3);
      if (p.rateType === 'floating' && p.asOfDate < '2026-12-05') {
        expect(p.isPreHikeStale).toBe(true);
      }
    }
  });
});
