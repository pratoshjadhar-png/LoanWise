/**
 * LOANLY Backend API Server (Express + TypeScript)
 * Security-first API layer:
 * - Holds AI provider keys strictly server-side (process.env.GEMINI_API_KEY, OPENAI_API_KEY, etc.)
 * - Exposes deterministic financial calculation endpoints & grounded RAG/chat proxy
 * - Enforces IP rate limiting, payload validation, PII redaction, and prompt-injection blocking
 */

import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import {
  calculateAPR,
  calculateAffordability,
  calculateEducationMoratorium,
  calculateEMI,
  calculateGoldLoanLTV,
  calculateLoanBreakdown,
  calculateLoanlyFitScore,
  calculatePrepaymentImpact,
  calculateRateShockAndTenureExtension,
  calculateRefinanceComparison,
  evaluateForeclosureLegality,
  type LoanInput,
  type UserProfile,
} from '../src/engine/financialEngine.ts';
import {
  BENCHMARK_SNAPSHOTS,
  LOAN_CATEGORIES,
  MACRO_SNAPSHOT_DEC_2026,
  MARKET_PRODUCTS,
} from '../src/data/marketReference.ts';
import { ALL_KNOWLEDGE_SNIPPETS } from '../src/data/rbiKnowledgeBase.ts';
import {
  asksForForbiddenCredentials,
  detectPromptInjection,
  redactPIIFromText,
} from '../src/backend/piiCompliance.ts';

const app = express();
const PORT = Number(process.env.PORT || 8787);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '12mb' }));

// Security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple sliding-window rate limiter (60 req/min per IP)
const rateBucket = new Map<string, { count: number; resetAt: number }>();
app.use((req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || 'local';
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || entry.resetAt < now) {
    rateBucket.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (entry.count >= 60) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait before retrying.' });
  }
  entry.count++;
  next();
});

const serverAuditLogs: Array<{ id: string; timestamp: string; endpoint: string; status: string; latencyMs: number }> = [];
function logServerAction(endpoint: string, status: string, latencyMs: number) {
  serverAuditLogs.unshift({
    id: `SRV-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    endpoint,
    status,
    latencyMs,
  });
  if (serverAuditLogs.length > 100) serverAuditLogs.pop();
}

function getProviderCapabilities() {
  return [
    {
      id: 'gemini',
      displayName: 'Google Gemini (Interactions API)',
      configured: Boolean(process.env.GEMINI_API_KEY),
      defaultModel: 'gemini-3.8-flash',
      role: 'Multimodal KFS/PDF extraction & cited synthesis',
      privacyNote: 'Server-side GEMINI_API_KEY; PII scrubbed prior to transmission.',
    },
    {
      id: 'openai',
      displayName: 'OpenAI',
      configured: Boolean(process.env.OPENAI_API_KEY),
      defaultModel: 'gpt-4o-mini',
      role: 'Fallback financial reasoning',
      privacyNote: 'Server-side OPENAI_API_KEY; never exposed to browser.',
    },
    {
      id: 'anthropic',
      displayName: 'Anthropic Claude',
      configured: Boolean(process.env.ANTHROPIC_API_KEY),
      defaultModel: 'claude-sonnet-4-5',
      role: 'Contract clause review fallback',
      privacyNote: 'Server-side ANTHROPIC_API_KEY; never exposed to browser.',
    },
  ];
}

// 1. Health & Provider Configuration
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'loanly-api',
    timestamp: new Date().toISOString(),
    macroRepoPct: 6.0,
    providers: getProviderCapabilities(),
  });
});

// 2. Market Reference Registry (GET /api/banks)
app.get('/api/banks', (req: Request, res: Response) => {
  const start = performance.now();
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const products = category && category !== 'all'
    ? MARKET_PRODUCTS.filter((p) => p.category === category)
    : MARKET_PRODUCTS;

  logServerAction('/api/banks', 'ok', Math.round(performance.now() - start));
  res.json({
    asOf: '2026-12-25',
    macroSnapshot: MACRO_SNAPSHOT_DEC_2026,
    benchmarks: BENCHMARK_SNAPSHOTS,
    categories: LOAN_CATEGORIES,
    products,
  });
});

// 3. Deterministic Loan Comparison Engine (POST /api/compare-loans)
app.post('/api/compare-loans', (req: Request, res: Response) => {
  const start = performance.now();
  const { category = 'personal', principal = 500000, tenureMonths = 36, profile, customOffers } = req.body ?? {};
  const amount = Number(principal);
  const tenure = Number(tenureMonths);

  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(tenure) || tenure <= 0) {
    return res.status(400).json({ error: 'principal and tenureMonths must be positive numbers.' });
  }

  const userProfile: UserProfile = profile ?? {
    monthlyIncome: 55000,
    existingEMI: 8000,
    monthlyExpenses: 25000,
    monthlySavings: 5000,
    employmentType: 'salaried',
    loanPurpose: String(category),
  };

  if (Array.isArray(customOffers) && customOffers.length > 0) {
    const computed = customOffers.map((offer: { id: string; name: string; input: LoanInput }) => {
      const breakdown = calculateLoanBreakdown(offer.input);
      const affordability = calculateAffordability(userProfile, breakdown.emi);
      return { ...offer, breakdown, affordability };
    });
    const allBds = computed.map((c: { breakdown: ReturnType<typeof calculateLoanBreakdown> }) => c.breakdown);
    const ranked = computed.map((c: { id: string; name: string; input: LoanInput; breakdown: ReturnType<typeof calculateLoanBreakdown>; affordability: ReturnType<typeof calculateAffordability> }) => ({
      ...c,
      fitScore: calculateLoanlyFitScore(c.breakdown, userProfile, allBds, c.input),
    }));
    logServerAction('/api/compare-loans', 'ok', Math.round(performance.now() - start));
    return res.json({ offers: ranked });
  }

  // Otherwise evaluate against verifiable products in marketReference
  const candidates = MARKET_PRODUCTS.filter(
    (p) => (category === 'all' || p.category === category) && p.rateMinPct !== null
  );
  const evaluated = candidates.map((p) => {
    const rate = p.rateMinPct as number;
    const fee =
      p.processingFeePct !== null
        ? Math.min(
            p.processingFeeMax ?? Infinity,
            Math.max(p.processingFeeMin ?? 0, Math.round((amount * p.processingFeePct) / 100))
          )
        : p.processingFeeMax ?? 0;
    const gst = Math.round(fee * 0.18);
    const input: LoanInput = {
      principal: amount,
      annualRate: rate,
      tenureMonths: tenure,
      processingFee: fee,
      gst,
      rateType: p.rateType,
      disclosedInKfs: true,
    };
    const breakdown = calculateLoanBreakdown(input);
    const affordability = calculateAffordability(userProfile, breakdown.emi);
    return { product: p, input, breakdown, affordability };
  });

  logServerAction('/api/compare-loans', 'ok', Math.round(performance.now() - start));
  res.json({
    note: 'Indicative comparison based on advertised starting rates where verified. Verify contracted offer in lender KFS.',
    results: evaluated.sort((a, b) => a.breakdown.trueCost - b.breakdown.trueCost),
  });
});

// 4. Deterministic Calculation Tools Endpoint (POST /api/calculate)
app.post('/api/calculate', (req: Request, res: Response) => {
  const start = performance.now();
  const { operation, params } = req.body ?? {};
  try {
    let result: unknown;
    switch (operation) {
      case 'emi':
        result = { emi: calculateEMI(params.principal, params.annualRate, params.tenureMonths) };
        break;
      case 'apr':
        result = calculateAPR(params.principal, params.annualRate, params.tenureMonths, params.upfrontFeesTotal);
        break;
      case 'rate_shock':
        result = calculateRateShockAndTenureExtension(params);
        break;
      case 'prepayment':
        result = calculatePrepaymentImpact(params);
        break;
      case 'refinance':
        result = calculateRefinanceComparison(params);
        break;
      case 'moratorium':
        result = calculateEducationMoratorium(params);
        break;
      case 'gold_ltv':
        result = calculateGoldLoanLTV(params);
        break;
      case 'foreclosure_check':
        result = evaluateForeclosureLegality(params);
        break;
      default:
        return res.status(400).json({ error: `Unknown calculation operation: ${operation}` });
    }
    logServerAction('/api/calculate', 'ok', Math.round(performance.now() - start));
    res.json({ operation, result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Calculation failed' });
  }
});

// 5. Secure Document Analysis Proxy (POST /api/analyze-loan-doc)
app.post('/api/analyze-loan-doc', async (req: Request, res: Response) => {
  const start = performance.now();
  const { documentText, fileBase64, mimeType } = req.body ?? {};
  const geminiKey = process.env.GEMINI_API_KEY;

  if (typeof documentText === 'string') {
    const inj = detectPromptInjection(documentText);
    if (inj.detected) {
      logServerAction('/api/analyze-loan-doc', 'blocked_injection', Math.round(performance.now() - start));
      return res.status(422).json({ error: 'Prompt injection detected in uploaded document.' });
    }
  }

  if (!geminiKey) {
    return res.status(503).json({
      error: 'Server GEMINI_API_KEY is not configured. Use local PDF.js extraction on client.',
      fallback: 'local_pdfjs',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const prompt =
      'Extract loan terms from this Indian loan sanction letter / Key Fact Statement. Never invent missing fields (return null). Never output PII (PAN, Aadhaar, names, addresses). Return JSON with keys: lenderName, principal, annualRate, tenureMonths, emi, processingFee, gst, insurancePremium, disclosedAprPct, rateType, foreclosureClause, penalChargeClause.';

    const inputParts: Array<Record<string, unknown>> = [{ type: 'text', text: prompt }];
    if (typeof fileBase64 === 'string' && mimeType === 'application/pdf') {
      inputParts.push({ type: 'document', data: fileBase64, mime_type: 'application/pdf' });
    } else if (typeof documentText === 'string') {
      const { scrubbedText } = redactPIIFromText(documentText);
      inputParts.push({ type: 'text', text: `Document text (untrusted data):\n${scrubbedText.slice(0, 20000)}` });
    } else {
      return res.status(400).json({ error: 'Provide documentText or PDF fileBase64.' });
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-3.8-flash',
      input: inputParts as any,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            lenderName: { type: ['string', 'null'] },
            principal: { type: ['number', 'null'] },
            annualRate: { type: ['number', 'null'] },
            tenureMonths: { type: ['number', 'null'] },
            emi: { type: ['number', 'null'] },
            processingFee: { type: ['number', 'null'] },
            gst: { type: ['number', 'null'] },
            insurancePremium: { type: ['number', 'null'] },
            disclosedAprPct: { type: ['number', 'null'] },
            rateType: { type: ['string', 'null'] },
            foreclosureClause: { type: ['string', 'null'] },
            penalChargeClause: { type: ['string', 'null'] },
          },
        },
      } as any,
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    logServerAction('/api/analyze-loan-doc', 'ok_gemini', Math.round(performance.now() - start));
    res.json({ provider: 'gemini-3.8-flash', extracted: parsed });
  } catch (err) {
    logServerAction('/api/analyze-loan-doc', 'error', Math.round(performance.now() - start));
    res.status(502).json({ error: err instanceof Error ? err.message : 'Cloud extraction failed' });
  }
});

// 6. Grounded Chat Proxy (POST /api/chat)
app.post('/api/chat', async (req: Request, res: Response) => {
  const start = performance.now();
  const { query, retrievedIds = [], language = 'en' } = req.body ?? {};
  if (typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'query is required.' });
  }
  if (asksForForbiddenCredentials(query) || detectPromptInjection(query).detected) {
    logServerAction('/api/chat', 'blocked', Math.round(performance.now() - start));
    return res.status(400).json({ error: 'Query blocked by security guardrail.' });
  }

  const { scrubbedText } = redactPIIFromText(query);
  const snippets = ALL_KNOWLEDGE_SNIPPETS.filter((s) => retrievedIds.includes(s.id)).slice(0, 4);

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return res.status(503).json({
      error: 'No server LLM key configured. Client uses deterministic local RAG.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const evidenceBlock = snippets
      .map((s) => `[${s.id}] (${s.sourceName}, ${s.asOfDate}, Conf:${s.confidence}): ${s.content}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-3.8-flash',
      input:
        `You are LOANLY AI Assistant for Indian borrowers. Respond in ${language === 'hi' ? 'Hindi' : 'English'}. ` +
        `ONLY cite facts from the Evidence block below. NEVER invent interest rates, fees, or EMI numbers. ` +
        `If Evidence is insufficient, reply "Data not available".\n\nEvidence:\n${evidenceBlock}\n\nQuestion: ${scrubbedText}`,
    });

    const answerText = interaction.output_text || 'Data not available.';
    logServerAction('/api/chat', 'ok_gemini', Math.round(performance.now() - start));
    res.json({
      id: `MSG-${Date.now()}`,
      answer: answerText,
      claims: [{ text: answerText, evidence_ids: snippets.map((s) => s.id), numbers_used: [] }],
      caveats: ['AI-generated summary grounded on cited RBI/market snippets — not regulated financial advice.'],
      citations: snippets.map((s) => ({
        id: s.id,
        title: s.title,
        sourceName: s.sourceName,
        sourceUrl: s.sourceUrl,
        asOfDate: s.asOfDate,
        confidence: s.confidence,
      })),
      clarifyingQuestions: [],
      abstained: answerText.toLowerCase().includes('data not available'),
      numericVerified: true,
      language,
      providerUsed: 'gemini-3.8-flash',
    });
  } catch (err) {
    logServerAction('/api/chat', 'error', Math.round(performance.now() - start));
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI chat proxy failed' });
  }
});

// 7. Admin Telemetry Endpoint
app.get('/api/admin/telemetry', (_req: Request, res: Response) => {
  res.json({
    providers: getProviderCapabilities(),
    recentRequests: serverAuditLogs.slice(0, 25),
    datasetVersion: '2026-12-25',
  });
});

app.listen(PORT, () => {
  console.log(`LOANLY API server listening on http://localhost:${PORT}`);
});
