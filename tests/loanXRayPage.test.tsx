import { describe, expect, it } from 'vitest';
import type { ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import * as xrayPage from '../src/pages/LoanXRayPage';
import { createDemoXRayResult } from '../src/ai/demoXRayResult';
import type { DocumentXRayResult } from '../src/ai/documentPipeline';
import { AppProvider } from '../src/store/appStore';

type ReportProps = {
  result: DocumentXRayResult;
  onStartNewScan: () => void;
};

const LoanXRayPage = xrayPage.LoanXRayPage;
const LoanXRayReport = (xrayPage as unknown as { LoanXRayReport?: ComponentType<ReportProps> }).LoanXRayReport;

describe('Loan X-Ray upload entry', () => {
  it('offers every document format accepted by the local parser and keeps the sample action available', () => {
    const html = renderToStaticMarkup(
      <AppProvider>
        <MemoryRouter>
          <LoanXRayPage />
        </MemoryRouter>
      </AppProvider>,
    );

    expect(html).toContain('accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.md"');
    expect(html).toContain('Choose a loan document');
    expect(html).toContain('Try with demo document');
  });

  it('labels sample reports as fictional and separates disclosed APR from calculated APR', () => {
    expect(LoanXRayReport).toBeTypeOf('function');
    if (!LoanXRayReport) return;

    const html = renderToStaticMarkup(
      <LoanXRayReport result={createDemoXRayResult()} onStartNewScan={() => undefined} />,
    );

    expect(html).toContain('FICTIONAL SAMPLE');
    expect(html).toContain('NOT A LENDER OFFER');
    expect(html).toContain('PRINCIPAL (SAMPLE INPUT)');
    expect(html).toContain('SAMPLE EMI (ENGINE-CALCULATED)');
    expect(html).toContain('APR shown in sample');
    expect(html).toContain('Calculated effective APR');
  });

  it('shows missing extracted and calculated values without substituting zero', () => {
    expect(LoanXRayReport).toBeTypeOf('function');
    if (!LoanXRayReport) return;

    const sample = createDemoXRayResult();
    const documentResult: DocumentXRayResult = {
      ...sample,
      source: 'document',
      extractedFields: {
        ...sample.extractedFields,
        principal: { ...sample.extractedFields.principal, value: null },
        annualRate: { ...sample.extractedFields.annualRate, value: null },
        emi: { ...sample.extractedFields.emi, value: null },
        disclosedAprPct: { ...sample.extractedFields.disclosedAprPct, value: null },
      },
      computedMetrics: { ...sample.computedMetrics, computedEffectiveAprPct: null },
    };

    const html = renderToStaticMarkup(
      <LoanXRayReport result={documentResult} onStartNewScan={() => undefined} />,
    );

    expect(html).toContain('UPLOADED DOCUMENT');
    expect(html).toContain('Not found');
    expect(html).toContain('Not calculated');
    expect(html).toContain('APR disclosed in document');
    expect(html).toContain('PRINCIPAL (EXTRACTED)');
    expect(html).toContain('Calculated effective APR');
  });
});
