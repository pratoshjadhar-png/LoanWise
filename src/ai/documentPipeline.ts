/**
 * LOANLY Document Intelligence Pipeline (Loan X-Ray)
 * - Validates file type, size (<=10 MB), and magic bytes (PDF/PNG/JPEG/TXT)
 * - Extracts real PDF page text via Mozilla PDF.js (`pdfjs-dist`) in-browser
 * - Detects prompt injection attempts inside documents (treats doc content as untrusted data)
 * - Scrubs Indian PII (PAN, Aadhaar, phone, email, account numbers) before processing
 * - Extracts structured loan fields & clauses with exact page numbers and confidence badges
 * - Reconciles disclosed KFS APR / EMI against deterministic financialEngine calculations
 */

import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  calculateAPR,
  calculateEMI,
  evaluateForeclosureLegality,
  type RateType,
} from '../engine/financialEngine';
import {
  appendAuditLog,
  detectPromptInjection,
  redactPIIFromText,
} from '../backend/piiCompliance';
import { ragService } from './ragService';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type DocumentType =
  | 'kfs'
  | 'sanction_letter'
  | 'loan_agreement'
  | 'repayment_schedule'
  | 'fee_schedule'
  | 'unknown';

export interface PageText {
  pageNumber: number;
  text: string;
}

export interface ExtractedFieldWithEvidence<T> {
  value: T | null;
  pageNumber: number | null;
  confidence: 'H' | 'M' | 'L';
  rawMatch?: string;
}

export interface ClauseFinding {
  id: string;
  clauseNumber: string;
  title: string;
  pageNumber: number;
  snippet: string;
  riskLevel: 'low' | 'medium' | 'high';
  plainExplanation: string;
  ruleCitation: string;
}

export interface InconsistencyFinding {
  id: string;
  field: string;
  disclosedValue: string;
  computedOrRuleValue: string;
  severity: 'info' | 'warning' | 'critical';
  description: string;
}

export interface DocumentXRayResult {
  source: 'document' | 'sample';
  docId: string;
  fileName: string;
  fileSizeBytes: number;
  docType: DocumentType;
  docTypeConfidence: number;
  pageCount: number;
  piiRedactionCount: number;
  pages: PageText[];
  extractedFields: {
    lenderName: ExtractedFieldWithEvidence<string>;
    principal: ExtractedFieldWithEvidence<number>;
    annualRate: ExtractedFieldWithEvidence<number>;
    tenureMonths: ExtractedFieldWithEvidence<number>;
    emi: ExtractedFieldWithEvidence<number>;
    processingFee: ExtractedFieldWithEvidence<number>;
    gst: ExtractedFieldWithEvidence<number>;
    insurancePremium: ExtractedFieldWithEvidence<number>;
    disclosedAprPct: ExtractedFieldWithEvidence<number>;
    rateType: ExtractedFieldWithEvidence<RateType>;
    benchmark: ExtractedFieldWithEvidence<string>;
    foreclosureClause: ExtractedFieldWithEvidence<string>;
    prepaymentClause: ExtractedFieldWithEvidence<string>;
    penalChargeClause: ExtractedFieldWithEvidence<string>;
    sanctionDate: ExtractedFieldWithEvidence<string>;
  };
  computedMetrics: {
    computedEmi: number | null;
    computedNominalAprPct: number | null;
    computedEffectiveAprPct: number | null;
    netDisbursed: number | null;
  };
  clauses: ClauseFinding[];
  inconsistencies: InconsistencyFinding[];
  warnings: string[];
  extractionEngine: 'pdfjs_local' | 'text_local' | 'image_ocr_unavailable' | 'gemini_server_enhanced' | 'sample_data';
  requiresUserConfirmation: boolean;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

async function validateFileMagicBytes(file: File): Promise<'pdf' | 'png' | 'jpeg' | 'text'> {
  if (file.size === 0) throw new Error('Uploaded file is empty.');
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 10 MB safety limit.');
  }

  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46; // %PDF
  if (isPdf) return 'pdf';

  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  if (isPng) return 'png';

  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (isJpeg) return 'jpeg';

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (file.type === 'text/plain' || ext === 'txt' || ext === 'csv' || ext === 'md') {
    return 'text';
  }

  throw new Error('Unsupported or disguised file format. Only valid PDF, PNG, JPG, or TXT documents up to 10 MB are permitted.');
}

async function extractPagesFromPDF(file: File): Promise<PageText[]> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pages: PageText[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push({
      pageNumber: pageNum,
      text: strings.join(' ').replace(/\s+/g, ' ').trim(),
    });
  }
  return pages;
}

function parseINRNumber(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[,₹Rs.\sINR]/gi, '');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
}

function findPatternAcrossPages(
  pages: PageText[],
  patterns: RegExp[],
  parser: (match: RegExpMatchArray) => string | number | null
): ExtractedFieldWithEvidence<any> {
  for (const page of pages) {
    for (const rx of patterns) {
      const m = page.text.match(rx);
      if (m) {
        const val = parser(m);
        if (val !== null && val !== undefined && val !== '') {
          return {
            value: val,
            pageNumber: page.pageNumber,
            confidence: 'H',
            rawMatch: m[0].slice(0, 100),
          };
        }
      }
    }
  }
  return { value: null, pageNumber: null, confidence: 'L' };
}

function classifyDocument(fullText: string): { docType: DocumentType; confidence: number } {
  const lower = fullText.toLowerCase();
  if (lower.includes('key fact statement') || lower.includes('kfs') || lower.includes('annual percentage rate')) {
    return { docType: 'kfs', confidence: 0.94 };
  }
  if (lower.includes('sanction letter') || lower.includes('loan sanction')) {
    return { docType: 'sanction_letter', confidence: 0.91 };
  }
  if (lower.includes('repayment schedule') || lower.includes('amortization')) {
    return { docType: 'repayment_schedule', confidence: 0.88 };
  }
  if (lower.includes('schedule of charges') || lower.includes('fee schedule')) {
    return { docType: 'fee_schedule', confidence: 0.85 };
  }
  if (lower.includes('loan agreement') || lower.includes('terms and conditions')) {
    return { docType: 'loan_agreement', confidence: 0.82 };
  }
  return { docType: 'unknown', confidence: 0.45 };
}

export async function analyzeLoanDocument(file: File): Promise<DocumentXRayResult> {
  const fileKind = await validateFileMagicBytes(file);
  const docId = `DOC-${Date.now().toString(36).toUpperCase()}`;

  let rawPages: PageText[] = [];
  let extractionEngine: DocumentXRayResult['extractionEngine'] = 'pdfjs_local';
  const warnings: string[] = [];

  if (fileKind === 'pdf') {
    rawPages = await extractPagesFromPDF(file);
    const totalChars = rawPages.reduce((acc, p) => acc + p.text.length, 0);
    if (totalChars < 40) {
      warnings.push(
        'This PDF appears to be a scanned image with very little embedded text. Review or enter fields manually, or enable server-side multimodal extraction.'
      );
    }
  } else if (fileKind === 'text') {
    const text = await file.text();
    rawPages = [{ pageNumber: 1, text }];
    extractionEngine = 'text_local';
  } else {
    // PNG / JPEG image uploaded
    extractionEngine = 'image_ocr_unavailable';
    rawPages = [
      {
        pageNumber: 1,
        text: '',
      },
    ];
    warnings.push(
      'Local browser OCR is not enabled for raw images without backend Gemini Vision / Cloud Document AI credentials. No fields were guessed — please review and enter numbers below or upload a text-based PDF.'
    );
  }

  // 1. Prompt-Injection Guard & PII Scrubbing
  let piiRedactionCount = 0;
  const sanitizedPages: PageText[] = rawPages.map((p) => {
    const inj = detectPromptInjection(p.text);
    if (inj.detected) {
      appendAuditLog({
        action: 'security_block',
        summary: `Prompt injection blocked in uploaded document ${file.name} (page ${p.pageNumber})`,
        status: 'blocked',
      });
      throw new Error(
        `Security block: Document text on page ${p.pageNumber} contains instruction-override text ("${inj.matchedPattern}"). Upload rejected.`
      );
    }
    const { scrubbedText, redactionCount } = redactPIIFromText(p.text);
    piiRedactionCount += redactionCount;
    return { pageNumber: p.pageNumber, text: scrubbedText };
  });

  const combinedText = sanitizedPages.map((p) => p.text).join('\n');
  const { docType, confidence: docTypeConfidence } = classifyDocument(combinedText);

  // 2. Structured Field Extraction with exact page citations (never fabricates missing fields)
  const lenderName = findPatternAcrossPages(
    sanitizedPages,
    [
      /(?:Lender|Bank\s*Name|Issued\s*by)\s*[:-]\s*([A-Za-z0-9\s.&]{3,45})/i,
      /\b(State Bank of India|HDFC Bank|ICICI Bank|Axis Bank|Kotak Mahindra Bank|Indian Bank|Bank of Baroda|Punjab National Bank|Canara Bank|IDFC FIRST Bank|Apex Bank|Nova Finance|Urban Credit)\b/i,
    ],
    (m) => m[1]?.trim() || null
  );

  const principal = findPatternAcrossPages(
    sanitizedPages,
    [
      /(?:Loan\s*Amount|Sanctioned\s*Amount|Principal\s*Amount|Amount\s*Sanctioned)\s*[:-]?\s*(?:INR|Rs\.?|₹)?\s*([0-9,]+(?:\.[0-9]+)?)/i,
    ],
    (m) => parseINRNumber(m[1])
  );

  const annualRate = findPatternAcrossPages(
    sanitizedPages,
    [
      /(?:Interest\s*Rate|Rate\s*of\s*Interest|ROI)\s*[:-]?\s*([0-9]{1,2}(?:\.[0-9]{1,2})?)\s*%/i,
    ],
    (m) => {
      const v = Number(m[1]);
      return v > 0 && v < 60 ? v : null;
    }
  );

  const tenureMonths = findPatternAcrossPages(
    sanitizedPages,
    [
      /(?:Tenure|Loan\s*Tenure|Number\s*of\s*(?:Monthly\s*)?Installments|EMIs)\s*[:-]?\s*([0-9]{1,3})\s*(?:months|mos|installments)?/i,
      /([0-9]{1,2})\s*years?\s*\(?([0-9]{1,3})\s*months\)?/i,
    ],
    (m) => {
      const v = Number(m[2] ?? m[1]);
      return v >= 1 && v <= 480 ? v : null;
    }
  );

  const emi = findPatternAcrossPages(
    sanitizedPages,
    [
      /(?:Monthly\s*EMI|EMI\s*Amount|Installment\s*Amount)\s*[:-]?\s*(?:INR|Rs\.?|₹)?\s*([0-9,]+(?:\.[0-9]+)?)/i,
    ],
    (m) => parseINRNumber(m[1])
  );

  const processingFee = findPatternAcrossPages(
    sanitizedPages,
    [
      /(?:Processing\s*Fee|Processing\s*Charges?)\s*[:-]?\s*(?:INR|Rs\.?|₹)?\s*([0-9,]+(?:\.[0-9]+)?)/i,
    ],
    (m) => parseINRNumber(m[1])
  );

  const gst = findPatternAcrossPages(
    sanitizedPages,
    [/(?:GST|Goods\s*(?:&|and)\s*Services\s*Tax)\s*(?:@\s*18%)?\s*[:-]?\s*(?:INR|Rs\.?|₹)?\s*([0-9,]+(?:\.[0-9]+)?)/i],
    (m) => parseINRNumber(m[1])
  );

  const insurancePremium = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Insurance\s*(?:Premium|Charge)|Credit\s*Shield)\s*[:-]?\s*(?:INR|Rs\.?|₹)?\s*([0-9,]+(?:\.[0-9]+)?)/i],
    (m) => parseINRNumber(m[1])
  );

  const disclosedAprPct = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Annual\s*Percentage\s*Rate|APR)\s*[:-]?\s*([0-9]{1,2}(?:\.[0-9]{1,2})?)\s*%/i],
    (m) => {
      const v = Number(m[1]);
      return v > 0 && v < 80 ? v : null;
    }
  );

  const rateType = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Rate\s*Type|Interest\s*Type)\s*[:-]?\s*(Floating|Fixed|Hybrid)/i, /\b(Floating|Fixed)\s*(?:Rate|Interest)\b/i],
    (m) => (m[1]?.toLowerCase() as RateType) || null
  );

  const benchmark = findPatternAcrossPages(
    sanitizedPages,
    [/\b(EBLR|RLLR|BRLLR|RBLR|MCLR(?:\s*1Y|\s*2Y)?|Repo\s*Rate)\b/i],
    (m) => m[1] || null
  );

  const foreclosureClause = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Foreclosure|Pre-?closure)\s*(?:Charge|Fee|Penalty)?\s*[:-]?\s*([^.;\n]{3,90})/i],
    (m) => m[1]?.trim() || null
  );

  const prepaymentClause = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Part[\s-]?Prepayment|Prepayment)\s*(?:Charge|Fee|Penalty)?\s*[:-]?\s*([^.;\n]{3,90})/i],
    (m) => m[1]?.trim() || null
  );

  const penalChargeClause = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Penal\s*(?:Charge|Interest)|Late\s*Payment\s*(?:Fee|Charge))\s*[:-]?\s*([^.;\n]{3,90})/i],
    (m) => m[1]?.trim() || null
  );

  const sanctionDate = findPatternAcrossPages(
    sanitizedPages,
    [/(?:Sanction\s*Date|Date\s*of\s*Issue|Effective\s*Date)\s*[:-]?\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4})/i],
    (m) => m[1]?.trim() || null
  );

  // 3. Clause Identification
  const clauses: ClauseFinding[] = [];
  if (foreclosureClause.value) {
    const fcMatch = String(foreclosureClause.value).match(/([0-9]+(?:\.[0-9]+)?)\s*%/);
    const fcPct = fcMatch ? Number(fcMatch[1]) : 0;
    const isFloating = rateType.value === 'floating';
    clauses.push({
      id: 'CL-FORECLOSURE',
      clauseNumber: 'Foreclosure / Pre-closure',
      title: `Foreclosure Term: "${foreclosureClause.value}"`,
      pageNumber: foreclosureClause.pageNumber ?? 1,
      snippet: foreclosureClause.rawMatch ?? foreclosureClause.value,
      riskLevel: isFloating && fcPct > 0 ? 'high' : fcPct > 0 ? 'medium' : 'low',
      plainExplanation:
        isFloating && fcPct > 0
          ? `Document mentions ${fcPct}% foreclosure charge alongside a floating rate. Under RBI Pre-payment Directions (2025), floating-rate retail loans to individuals for non-business purposes cannot carry foreclosure charges.`
          : `States: "${foreclosureClause.value}". Confirm whether this matches your KFS.`,
      ruleCitation: 'RBI Pre-payment Charges on Loans Directions, 2025 (effective 1 Jan 2026)',
    });
  }

  if (penalChargeClause.value) {
    const mentionsInterest = /penal\s*interest|compound/i.test(penalChargeClause.value);
    clauses.push({
      id: 'CL-PENAL',
      clauseNumber: 'Penal Charges',
      title: `Delayed Payment Clause: "${penalChargeClause.value}"`,
      pageNumber: penalChargeClause.pageNumber ?? 1,
      snippet: penalChargeClause.rawMatch ?? penalChargeClause.value,
      riskLevel: mentionsInterest ? 'high' : 'low',
      plainExplanation: mentionsInterest
        ? 'Appears to refer to penal interest or compounding, which conflicts with RBI Fair Lending Practice (effective 1 Jan 2024) requiring flat penal charges only.'
        : 'Appears structured as a flat penal charge. Confirm no compounding applies.',
      ruleCitation: 'RBI Fair Lending Practice — Penal Charges Circular (18 Aug 2023)',
    });
  }

  if (insurancePremium.value && insurancePremium.value > 0) {
    clauses.push({
      id: 'CL-INSURANCE',
      clauseNumber: 'Bundled Insurance',
      title: `Insurance Charge Detected: ₹${insurancePremium.value.toLocaleString('en-IN')}`,
      pageNumber: insurancePremium.pageNumber ?? 1,
      snippet: insurancePremium.rawMatch ?? `₹${insurancePremium.value}`,
      riskLevel: 'medium',
      plainExplanation:
        'Third-party insurance must be itemized in your KFS APR and cannot be forced as a condition for loan sanction.',
      ruleCitation: 'RBI KFS Directions (Apr 2024) & IRDAI Fair Practices',
    });
  }

  // 4. Independent Deterministic Verification & Inconsistency Checks
  const inconsistencies: InconsistencyFinding[] = [];
  let computedEmi: number | null = null;
  let computedNominalAprPct: number | null = null;
  let computedEffectiveAprPct: number | null = null;
  let netDisbursed: number | null = null;

  if (principal.value && annualRate.value && tenureMonths.value) {
    computedEmi = calculateEMI(principal.value, annualRate.value, tenureMonths.value);
    const procFee = processingFee.value ?? 0;
    const gstVal = gst.value ?? (procFee > 0 ? Math.round(procFee * 0.18) : 0);
    const insVal = insurancePremium.value ?? 0;
    const totalUpfront = procFee + gstVal + insVal;
    const apr = calculateAPR(principal.value, annualRate.value, tenureMonths.value, totalUpfront);
    computedNominalAprPct = apr.nominalAnnualAprPct;
    computedEffectiveAprPct = apr.effectiveAnnualAprPct;
    netDisbursed = apr.netDisbursed;

    if (emi.value && Math.abs(emi.value - computedEmi) > 25) {
      inconsistencies.push({
        id: 'INC-EMI',
        field: 'Monthly EMI',
        disclosedValue: `₹${emi.value.toLocaleString('en-IN')}`,
        computedOrRuleValue: `₹${computedEmi.toLocaleString('en-IN')}`,
        severity: 'warning',
        description:
          'Extracted EMI differs from standard reducing-balance EMI by more than ₹25. Check whether broken-period interest, flat-rate pricing, or financed insurance is included.',
      });
    }

    if (disclosedAprPct.value) {
      const diffNom = Math.abs(disclosedAprPct.value - computedNominalAprPct);
      const diffEff = Math.abs(disclosedAprPct.value - computedEffectiveAprPct);
      if (Math.min(diffNom, diffEff) > 0.25) {
        inconsistencies.push({
          id: 'INC-APR',
          field: 'KFS / Document APR',
          disclosedValue: `${disclosedAprPct.value}%`,
          computedOrRuleValue: `${computedNominalAprPct}% nominal / ${computedEffectiveAprPct}% effective`,
          severity: 'critical',
          description:
            'Disclosed APR diverges by more than 25 bps from the IRR calculated from net disbursed amount vs EMI stream. Ask lender for exact APR cash-flow workings.',
        });
      }
    }
  }

  if (foreclosureClause.value && rateType.value) {
    const fcMatch = String(foreclosureClause.value).match(/([0-9]+(?:\.[0-9]+)?)\s*%/);
    const fcPct = fcMatch ? Number(fcMatch[1]) : 0;
    const fcCheck = evaluateForeclosureLegality({
      rateType: rateType.value,
      foreclosurePct: fcPct,
      disclosedInKfs: docType === 'kfs',
      outstandingPrincipal: principal.value ?? 500000,
    });
    if (fcCheck.violationDetected) {
      inconsistencies.push({
        id: 'INC-FORECLOSURE',
        field: 'Foreclosure Penalty',
        disclosedValue: `${fcPct}%`,
        computedOrRuleValue: '0% mandatory on floating individual loans',
        severity: 'critical',
        description: fcCheck.explanation,
      });
    }
  }

  // 5. Ingest sanitized document chunks into session RAG so AI Advisor can cite exact pages
  if (combinedText.trim().length > 20) {
    ragService.ingestSessionDocument(docId, sanitizedPages);
  }

  appendAuditLog({
    action: 'doc_scan',
    summary: `Scanned ${file.name} (${docType}, ${sanitizedPages.length} pages, ${piiRedactionCount} PII items scrubbed)`,
    evidenceIds: clauses.map((c) => c.id),
    status: 'ok',
  });

  return {
    source: 'document',
    docId,
    fileName: file.name,
    fileSizeBytes: file.size,
    docType,
    docTypeConfidence,
    pageCount: sanitizedPages.length,
    piiRedactionCount,
    pages: sanitizedPages,
    extractedFields: {
      lenderName,
      principal,
      annualRate,
      tenureMonths,
      emi,
      processingFee,
      gst,
      insurancePremium,
      disclosedAprPct,
      rateType,
      benchmark,
      foreclosureClause,
      prepaymentClause: prepaymentClause,
      penalChargeClause,
      sanctionDate,
    },
    computedMetrics: {
      computedEmi,
      computedNominalAprPct,
      computedEffectiveAprPct,
      netDisbursed,
    },
    clauses,
    inconsistencies,
    warnings,
    extractionEngine,
    requiresUserConfirmation: true,
  };
}
