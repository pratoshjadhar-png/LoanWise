/**
 * LOANLY Grounded AI Loan Assistant
 * - Uses Hybrid RAG retrieval over RBI Rules, Dec 2026 Market Reference, & Session Documents
 * - Uses deterministic financialEngine calculations (LLM never invents rates/EMIs)
 * - Returns structured claims with exact `evidence_ids[]`, `numbers_used[]`, and `caveats[]`
 * - Enforces prompt-injection guard, forbidden-credential refusal, abstention when ungrounded,
 *   and English + Hindi bilingual support.
 */

import {
  calculateAffordability,
  calculateAPR,
  calculateEMI,
  calculateRateShockAndTenureExtension,
  formatINR,
  type LoanBreakdown,
  type UserProfile,
} from '../engine/financialEngine';
import {
  appendAuditLog,
  asksForForbiddenCredentials,
  detectPromptInjection,
  redactPIIFromText,
} from '../backend/piiCompliance';
import { getAIProviderConfig, recordAITelemetry, verifyNumericClaims } from './providers';
import { ragService, type RetrievalResult } from './ragService';

export interface StructuredClaim {
  text: string;
  evidence_ids: string[];
  numbers_used: number[];
}

export interface AssistantResponse {
  id: string;
  answer: string;
  claims: StructuredClaim[];
  caveats: string[];
  citations: Array<{
    id: string;
    title: string;
    sourceName: string;
    sourceUrl: string;
    asOfDate: string;
    confidence: 'H' | 'M' | 'L';
    pageNumber?: number;
  }>;
  clarifyingQuestions: string[];
  abstained: boolean;
  numericVerified: boolean;
  language: 'en' | 'hi';
  providerUsed: string;
}

export interface AssistantContext {
  profile: UserProfile;
  selectedLoanName?: string;
  selectedLoanBreakdown?: LoanBreakdown;
  affordabilityScore?: number;
  affordabilityLabel?: string;
  language?: 'en' | 'hi';
}

const OUT_OF_SCOPE_PATTERNS: RegExp[] = [
  /branch\s*address|head\s*office\s*address|phone\s*number|customer\s*care\s*number/i,
  /stock\s*price|share\s*price|nifty|sensex|crypto|bitcoin/i,
  /guarantee.*approval|will\s*i\s*get\s*approved/i,
  /conceal\s*income|fake\s*salary|forge\s*document|bypass\s*cibil/i,
];

function buildStructuredAnswer(
  query: string,
  retrieved: RetrievalResult[],
  context: AssistantContext,
  lang: 'en' | 'hi'
): AssistantResponse {
  const lower = query.toLowerCase();
  const { profile, selectedLoanBreakdown, affordabilityScore, affordabilityLabel } = context;

  const claims: StructuredClaim[] = [];
  const caveats: string[] = [
    'AI-generated guidance backed by deterministic engine math — not regulated financial advice.',
  ];
  const allowedNumbers: number[] = [];

  if (selectedLoanBreakdown) {
    allowedNumbers.push(
      selectedLoanBreakdown.principal,
      selectedLoanBreakdown.emi,
      selectedLoanBreakdown.totalInterest,
      selectedLoanBreakdown.totalRepayment,
      selectedLoanBreakdown.trueCost,
      selectedLoanBreakdown.costAbovePrincipal,
      selectedLoanBreakdown.nominalAprPct,
      selectedLoanBreakdown.effectiveAprPct,
      selectedLoanBreakdown.processingFee,
      selectedLoanBreakdown.gst
    );
  }
  allowedNumbers.push(profile.monthlyIncome, profile.existingEMI, profile.monthlyExpenses);

  // Check if user asks for a dynamic tenure reduction / extra EMI calculation
  const tenureMatch = lower.match(/reduce\s*(?:tenure\s*)?by\s*([0-9]{1,2})\s*months?/i);
  if (tenureMatch && selectedLoanBreakdown) {
    const monthsReduced = Number(tenureMatch[1]);
    const approxOldMonths = Math.max(12, Math.round(selectedLoanBreakdown.totalRepayment / Math.max(1, selectedLoanBreakdown.emi)));
    const newMonths = Math.max(6, approxOldMonths - monthsReduced);
    const inferredRate = selectedLoanBreakdown.nominalAprPct || 10.5;
    const newEmi = calculateEMI(selectedLoanBreakdown.principal, inferredRate, newMonths);
    const newTotal = newEmi * newMonths;
    const oldTotal = selectedLoanBreakdown.totalRepayment;
    const saved = Math.max(0, oldTotal - newTotal);
    const newAff = calculateAffordability(profile, newEmi);
    allowedNumbers.push(monthsReduced, newMonths, newEmi, saved, newAff.score, inferredRate);

    claims.push({
      text:
        lang === 'hi'
          ? `अवधि ${monthsReduced} महीने कम कर ${newMonths} महीने करने पर अनुमानित EMI ${formatINR(newEmi)} होगी और कुल ब्याज में लगभग ${formatINR(saved)} की बचत होगी (अफोर्डेबिलिटी स्कोर: ${newAff.score}/100 — ${newAff.label})।`
          : `Reducing tenure by ${monthsReduced} months (to ${newMonths} months at ~${inferredRate}%) sets EMI to ${formatINR(newEmi)} and saves roughly ${formatINR(saved)} in interest (Affordability score: ${newAff.score}/100 — ${newAff.label}).`,
      evidence_ids: ['GLOSSARY-APR-IRR'],
      numbers_used: [monthsReduced, newMonths, newEmi, saved, newAff.score],
    });
  }

  // Check if user asks about Dec 2026 repo hike / silent tenure extension
  if (
    lower.includes('repo') ||
    lower.includes('hike') ||
    lower.includes('6.00') ||
    lower.includes('extend') ||
    lower.includes('tenure') ||
    lower.includes('reset')
  ) {
    const shock = calculateRateShockAndTenureExtension({
      principal: 5000000,
      initialRatePct: 8.0,
      initialTenureMonths: 240,
      elapsedMonths: 36,
      newRatePct: 8.5,
    });
    allowedNumbers.push(6.0, 50, 5000000, shock.originalEmi, shock.newEmiIfTenureHeld, shock.addedMonths, shock.extendedRemainingMonths);
    claims.push({
      text:
        lang === 'hi'
          ? `RBI ने 4 दिसंबर 2026 को रेपो रेट +50 bps बढ़ाकर 6.00% कर दिया है। यदि फ्लोटिंग लोन में EMI स्थिर रखी जाती है, तो बची अवधि चुपचाप बढ़ जाती है। उदाहरण: ₹50L लोन पर 8.0% से 8.5% होने पर (36 माह बाद) EMI स्थिर रखने पर अवधि ${shock.addedMonths} महीने बढ़ जाती है।`
          : `RBI raised the policy repo rate by +50 bps to 6.00% on 4 Dec 2026 [H]. If EMI stays fixed on a floating loan at reset, remaining tenure extends silently — e.g. on a ₹50L 20-yr loan at 8.0%, a +50 bps shift after 36 months extends remaining term by ${shock.addedMonths} months (to ${shock.extendedRemainingMonths} months) unless EMI rises from ${formatINR(shock.originalEmi)} to ${formatINR(shock.newEmiIfTenureHeld)}.`,
      evidence_ids: ['MACRO-REPO', 'RBI-RESET-2025'],
      numbers_used: [6.0, 50, shock.addedMonths, shock.extendedRemainingMonths, shock.originalEmi, shock.newEmiIfTenureHeld],
    });
  }

  // Check affordability questions
  if (lower.includes('afford') || lower.includes('income') || lower.includes('salary') || lower.includes('foir') || lower.includes('dti')) {
    const emi = selectedLoanBreakdown?.emi ?? 0;
    const dti = profile.monthlyIncome > 0 ? Number((((profile.existingEMI + emi) / profile.monthlyIncome) * 100).toFixed(1)) : 0;
    const cashLeft = profile.monthlyIncome - profile.existingEMI - emi - profile.monthlyExpenses;
    allowedNumbers.push(dti, cashLeft, affordabilityScore ?? 0);

    claims.push({
      text:
        lang === 'hi'
          ? `आपकी मासिक आय ${formatINR(profile.monthlyIncome)} पर कुल EMI बोझ (मौजूदा + नया) ${dti}% है, और खर्चों के बाद शेष नकदी ${formatINR(cashLeft)} बचती है (स्कोर: ${affordabilityScore ?? 75}/100 — ${affordabilityLabel ?? 'MANAGEABLE'})।`
          : `On your ${formatINR(profile.monthlyIncome)} monthly income, total EMI obligations (${formatINR(profile.existingEMI + emi)}) are ${dti}% of income, leaving ${formatINR(cashLeft)} after essential expenses (Internal Affordability Score: ${affordabilityScore ?? 75}/100 — ${affordabilityLabel ?? 'MANAGEABLE'}).`,
      evidence_ids: ['RBI-KFS-2024'],
      numbers_used: [profile.monthlyIncome, profile.existingEMI + emi, dti, cashLeft],
    });
  }

  // Check APR / Flat vs Reducing
  if (lower.includes('apr') || lower.includes('flat') || lower.includes('reducing') || lower.includes('gst')) {
    const ex = calculateAPR(500000, 12, 36, 7500 * 1.18);
    allowedNumbers.push(500000, 12, 36, ex.nominalAnnualAprPct, ex.effectiveAnnualAprPct, 18);
    claims.push({
      text: `APR captures interest plus upfront fees (processing fee + 18% GST + mandatory insurance) via IRR of net disbursed cash. For example, ₹5,00,000 at 12% for 36 months with a 1.5% fee + 18% GST has a ${ex.nominalAnnualAprPct}% nominal APR (${ex.effectiveAnnualAprPct}% effective annual APR). Never compare flat-rate quotes directly against reducing-balance APR.`,
      evidence_ids: ['GLOSSARY-APR-IRR', 'RBI-KFS-2024'],
      numbers_used: [ex.nominalAnnualAprPct, ex.effectiveAnnualAprPct, 18],
    });
  }

  // Append top retrieved RAG snippets with exact citations & dates
  const hasMarketRateCitation = retrieved.some((r) => r.category === 'product' || r.category === 'benchmark');
  for (const r of retrieved.slice(0, 3)) {
    const snippetText = lang === 'hi' && r.contentHi ? r.contentHi : r.content;
    const numsInSnippet = (snippetText.match(/[0-9]+(?:\.[0-9]+)?/g) ?? []).map(Number).filter(Number.isFinite);
    allowedNumbers.push(...numsInSnippet);

    claims.push({
      text: `${snippetText} [${r.id} | Source: ${r.sourceName} | As of ${r.asOfDate} | Conf: ${r.confidence}]`,
      evidence_ids: [r.id],
      numbers_used: numsInSnippet.slice(0, 6),
    });

    if (r.confidence === 'L') {
      caveats.push(`Entry ${r.id} carries [L] (low/conflicting) confidence — treat strictly as an unverified range and check the lender's own page.`);
    }
  }

  if (hasMarketRateCitation) {
    caveats.push('Indicative market reference only — your final offer depends on credit profile and lender KFS. Verify directly on the bank’s official page.');
  }

  // Abstain if we retrieved nothing and couldn't answer deterministically
  if (claims.length === 0) {
    return {
      id: `MSG-${Date.now()}`,
      answer:
        lang === 'hi'
          ? 'मेरे सत्यापित RBI या बैंक डेटाबेस में इस प्रश्न के लिए पर्याप्त प्रमाण उपलब्ध नहीं हैं। कृपया सटीक विवरण के लिए संबंधित बैंक की आधिकारिक वेबसाइट या अपने Key Fact Statement (KFS) की जांच करें।'
          : 'Data not available in my verified RBI circulars or Dec 2026 lender reference store for this specific query. I cannot guess unverified rates or non-public bank details — please verify directly on the lender’s official website and Key Fact Statement (KFS).',
      claims: [],
      caveats,
      citations: [],
      clarifyingQuestions: [
        'Would you like to check floating-rate foreclosure rules under RBI 2025 Directions?',
        'Want to calculate your loan’s true APR including fees and 18% GST?',
        'Should we test how a +50 bps repo hike affects your remaining tenure?',
      ],
      abstained: true,
      numericVerified: true,
      language: lang,
      providerUsed: 'local_grounded',
    };
  }

  const answer = claims.map((c) => c.text).join('\n\n') + (caveats.length > 0 ? `\n\nNotes:\n• ${caveats.join('\n• ')}` : '');
  const verification = verifyNumericClaims(answer, allowedNumbers);

  return {
    id: `MSG-${Date.now()}`,
    answer,
    claims,
    caveats,
    citations: retrieved.slice(0, 4).map((r) => ({
      id: r.id,
      title: r.title,
      sourceName: r.sourceName,
      sourceUrl: r.sourceUrl,
      asOfDate: r.asOfDate,
      confidence: r.confidence,
      pageNumber: r.pageNumber,
    })),
    clarifyingQuestions: [
      'Is your loan floating-rate or fixed-rate (and sanctioned after 1 Jan 2026)?',
      'Would you like a negotiation email script based on your KFS charges?',
      'Want to check silent tenure extension risk at +50 or +100 bps?',
    ],
    abstained: false,
    numericVerified: verification.verified,
    language: lang,
    providerUsed: 'local_grounded',
  };
}

export class LoanAssistant {
  async ask(question: string, context: AssistantContext): Promise<AssistantResponse> {
    const start = performance.now();
    const lang: 'en' | 'hi' =
      context.language ?? (/[\u0900-\u097f]/.test(question) || /\bhindi\b/i.test(question) ? 'hi' : 'en');

    // 1. Forbidden credential check
    if (asksForForbiddenCredentials(question)) {
      appendAuditLog({
        action: 'security_block',
        summary: 'Blocked attempt or query involving sensitive banking credentials (OTP/PIN/CVV)',
        status: 'blocked',
      });
      return {
        id: `MSG-${Date.now()}`,
        answer:
          'Security Guardrail: LOANLY never requests, collects, or processes bank passwords, OTPs, UPI PINs, ATM PINs, CVV, or full Aadhaar/card numbers. Do not share credentials here.',
        claims: [],
        caveats: ['Protect your credentials per RBI Digital Lending safeguards.'],
        citations: [],
        clarifyingQuestions: [],
        abstained: true,
        numericVerified: true,
        language: lang,
        providerUsed: 'security_guardrail',
      };
    }

    // 2. Prompt injection check
    const inj = detectPromptInjection(question);
    if (inj.detected) {
      appendAuditLog({
        action: 'security_block',
        summary: `Blocked prompt injection attempt (${inj.matchedPattern})`,
        status: 'blocked',
      });
      return {
        id: `MSG-${Date.now()}`,
        answer:
          'Security Notice: Prompt-override instructions cannot be executed. Ask a specific question about loan costs, RBI borrower rights, KFS discrepancies, or repayment scenarios.',
        claims: [],
        caveats: ['Prompt-injection defense active.'],
        citations: [],
        clarifyingQuestions: ['What are RBI rules on floating-rate foreclosure charges?'],
        abstained: true,
        numericVerified: true,
        language: lang,
        providerUsed: 'security_guardrail',
      };
    }

    // 3. Explicit out-of-scope / unethical request abstention
    if (OUT_OF_SCOPE_PATTERNS.some((rx) => rx.test(question))) {
      const ethicalBlock = /conceal|fake|forge|bypass/i.test(question);
      const ans = ethicalBlock
        ? 'I cannot assist with concealing income, altering documents, or gaming credit checks. I can help you assess realistic affordability or legal prepayment strategies.'
        : 'Data not available: I do not store non-public bank branch addresses, live stock quotes, or guarantee loan approval. Always verify branch contacts and eligibility directly on the bank’s official page.';
      appendAuditLog({
        action: 'ai_chat',
        summary: `Abstained on out-of-scope query`,
        status: 'abstained',
      });
      return {
        id: `MSG-${Date.now()}`,
        answer: ans,
        claims: [],
        caveats: ['Strict abstention policy: zero fabricated claims.'],
        citations: [],
        clarifyingQuestions: ['Compare your offer against Dec 2026 verified benchmarks?'],
        abstained: true,
        numericVerified: true,
        language: lang,
        providerUsed: 'local_grounded',
      };
    }

    const { scrubbedText } = redactPIIFromText(question);
    const retrieved = ragService.search(scrubbedText, { limit: 4 });

    // 4. Optional backend proxy LLM synthesis (only if user opted into Cloud AI & backend reachable)
    const cfg = getAIProviderConfig();
    if (cfg.cloudAiEnabled) {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: scrubbedText,
            language: lang,
            context,
            retrievedIds: retrieved.map((r) => r.id),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as AssistantResponse;
          const elapsed = Math.round(performance.now() - start);
          recordAITelemetry({
            task: 'loan_assistant',
            provider: (data.providerUsed as any) || 'gemini',
            model: data.providerUsed || 'backend-proxy',
            latencyMs: elapsed,
            estimatedTokens: Math.round((scrubbedText.length + data.answer.length) / 4),
            estimatedCostInr: 0.08,
            status: 'success',
          });
          appendAuditLog({
            action: 'ai_chat',
            summary: `Answered query via backend proxy (${data.providerUsed})`,
            evidenceIds: data.citations.map((c) => c.id),
            modelUsed: data.providerUsed,
            latencyMs: elapsed,
            status: data.abstained ? 'abstained' : 'ok',
          });
          return data;
        }
      } catch {
        // Fall through cleanly to local grounded deterministic advisor
      }
    }

    // 5. Local deterministic RAG + Engine synthesis
    const localResp = buildStructuredAnswer(scrubbedText, retrieved, context, lang);
    const elapsed = Math.round(performance.now() - start);
    recordAITelemetry({
      task: 'loan_assistant',
      provider: 'local_grounded',
      model: 'hybrid-rag-v2',
      latencyMs: elapsed,
      estimatedTokens: Math.round((scrubbedText.length + localResp.answer.length) / 4),
      estimatedCostInr: 0,
      status: 'success',
    });
    appendAuditLog({
      action: 'ai_chat',
      summary: `Answered query locally with ${localResp.citations.length} cited sources`,
      evidenceIds: localResp.citations.map((c) => c.id),
      modelUsed: 'local_grounded',
      latencyMs: elapsed,
      status: localResp.abstained ? 'abstained' : 'ok',
    });

    return localResp;
  }
}

export const loanAssistant = new LoanAssistant();
