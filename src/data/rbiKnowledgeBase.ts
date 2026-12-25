/**
 * LOANLY Grounded Regulatory & Product Knowledge Base (RAG Corpus)
 * Contains structured, cited snippets from RBI Directions (2023–2026),
 * Indian Macro Dec 2026 data, and glossary entries.
 *
 * Every AI answer MUST cite exact snippet IDs from this store and never fabricate rates.
 */

import { MARKET_PRODUCTS, BENCHMARK_SNAPSHOTS, MACRO_SNAPSHOT_DEC_2026 } from './marketReference';

export interface KnowledgeSnippet {
  id: string;
  category: 'rbi_rule' | 'macro' | 'benchmark' | 'product' | 'glossary';
  title: string;
  titleHi?: string;
  content: string;
  contentHi?: string;
  sourceName: string;
  sourceUrl: string;
  asOfDate: string;
  confidence: 'H' | 'M' | 'L';
  keywords: string[];
}

export const RBI_AND_GLOSSARY_SNIPPETS: KnowledgeSnippet[] = [
  {
    id: 'RBI-PREPAY-2025',
    category: 'rbi_rule',
    title: 'Pre-payment & Foreclosure Charges Directions (Effective 1 Jan 2026)',
    titleHi: 'प्री-पेमेंट और फोरक्लोजर शुल्क निर्देश (1 जनवरी 2026 से लागू)',
    content:
      'Under RBI Pre-payment Charges on Loans Directions, 2025 (issued 2 Jul 2025; effective for loans sanctioned or renewed on/after 1 Jan 2026), lenders CANNOT levy prepayment or foreclosure penalties on floating-rate term loans to individual borrowers for non-business purposes, in part or full, from any source of funds, with zero lock-in. Fixed-rate loans may carry a charge ONLY if explicitly disclosed in the sanction letter, loan agreement, and KFS.',
    contentHi:
      'आरबीआई के 2025 के प्री-पेमेंट निर्देशों (1 जनवरी 2026 से प्रभावी) के तहत, व्यक्तिगत गैर-व्यावसायिक फ्लोटिंग-रेट लोन पर कोई फोरक्लोजर या प्री-पेमेंट शुल्क नहीं लगाया जा सकता। फिक्स्ड-रेट लोन पर शुल्क तभी वैध है जब वह KFS और स्वीकृति पत्र में स्पष्ट रूप से लिखा हो।',
    sourceName: 'RBI Pre-payment Charges on Loans Directions, 2025',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2026-01-01',
    confidence: 'H',
    keywords: ['foreclosure', 'prepayment', 'penalty', 'closure', 'floating', 'fixed', 'rbi', 'rule', '2026', 'lock-in'],
  },
  {
    id: 'RBI-KFS-2024',
    category: 'rbi_rule',
    title: 'Mandatory Key Fact Statement (KFS) & All-In APR Disclosure',
    titleHi: 'अनिवार्य की फैक्ट स्टेटमेंट (KFS) और APR नियम',
    content:
      'RBI mandates a standardized Key Fact Statement (KFS) before loan execution for all retail and MSME term loans (effective 1 Oct 2024, consolidated Nov 2025). The KFS must itemize loan amount, net disbursal, interest rate, all-in Annual Percentage Rate (APR) including processing/insurance/legal fees, EMI schedule, and foreclosure terms, valid for at least 3 working days. Any charge omitted from the KFS cannot be levied later without explicit borrower consent.',
    contentHi:
      'आरबीआई के अनुसार लोन एग्रीमेंट से पहले एक मानकीकृत KFS देना अनिवार्य है। इसमें शुद्ध वितरण, कुल APR (सभी शुल्कों सहित) और फोरक्लोजर नियम होने चाहिए। KFS में न लिखा गया कोई भी शुल्क बिना सहमति के नहीं वसूला जा सकता।',
    sourceName: 'RBI Key Facts Statement Directions',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2025-11-28',
    confidence: 'M',
    keywords: ['kfs', 'key fact statement', 'apr', 'hidden fee', 'disclosure', 'consent', 'validity', 'working days'],
  },
  {
    id: 'RBI-RESET-2025',
    category: 'rbi_rule',
    title: 'Floating Rate Reset & Silent Tenure Extension Choices',
    titleHi: 'फ्लोटिंग रेट रीसेट और अवधि विस्तार विकल्प',
    content:
      'Per RBI Circular (18 Aug 2023, updated 1 Oct 2025), lenders must communicate benchmark resets clearly and give borrowers an explicit choice at reset between: (1) higher EMI, (2) longer tenure, or (3) a combination of both, plus quarterly statements of principal/interest recovered and remaining EMIs. Lenders cannot silently extend tenure indefinitely into negative amortization. Switching to fixed rate depends on lender board policy — ask explicitly and confirm switching fees.',
    contentHi:
      'ब्याज दर बढ़ने पर बैंक को रीसेट के समय EMI बढ़ाने, अवधि बढ़ाने या दोनों का विकल्प देना अनिवार्य है। ग्राहक को तिमाही स्टेटमेंट मिलना चाहिए।',
    sourceName: 'RBI Reset of Floating Interest Rate on EMI Based Personal Loans',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2025-10-01',
    confidence: 'M',
    keywords: ['reset', 'tenure', 'extension', 'emi', 'floating', 'repo', 'hike', 'eblr', 'rllr', 'switch', 'fixed'],
  },
  {
    id: 'RBI-PENAL-2024',
    category: 'rbi_rule',
    title: 'Ban on Compounding Penal Interest (Penal Charges Only)',
    titleHi: 'पेनल ब्याज चक्रवृद्धि पर प्रतिबंध',
    content:
      'Effective 1 Jan 2024 (circular 18 Aug 2023), penalties for delayed EMI or non-compliance must be treated strictly as flat "penal charges", NOT "penal interest" added to the loan interest rate. Capitalizing or compounding penal charges is prohibited, and the exact schedule must appear in the KFS.',
    contentHi:
      'देरी से EMI पर लगने वाला जुर्माना केवल एक तय प्रशासनिक शुल्क (Penal Charge) हो सकता है। इस पर चक्रवृद्धि ब्याज जोड़ना प्रतिबंधित है।',
    sourceName: 'RBI Fair Lending Practice — Penal Charges in Loan Accounts',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2024-01-01',
    confidence: 'H',
    keywords: ['penal', 'late', 'penalty', 'compound', 'overdue', 'delay', 'bounce', 'emi'],
  },
  {
    id: 'RBI-DLG-2025',
    category: 'rbi_rule',
    title: 'Digital Lending Directions 2025 (1-Day Cooling-Off & Direct Flow)',
    titleHi: 'डिजिटल लेंडिंग निर्देश 2025 (1 दिन का कूलिंग-ऑफ)',
    content:
      'Under RBI Digital Lending Directions (8 May 2025), app/digital borrowers receive a mandatory cooling-off / look-up period of at least 1 day after disbursal to exit by paying principal plus proportionate APR with zero penalty. All disbursals and repayments must flow directly between lender and borrower bank accounts (no pass-through pool accounts). Default Loss Guarantee (DLG) is capped at 5%.',
    contentHi:
      'डिजिटल लोन लेने के बाद कम से कम 1 दिन का कूलिंग-ऑफ पीरियड मिलता है, जिसमें बिना किसी जुर्माने के मूलधन व आनुपातिक ब्याज देकर लोन रद्द किया जा सकता है।',
    sourceName: 'RBI Digital Lending Directions, 2025',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2025-05-08',
    confidence: 'H',
    keywords: ['digital', 'cooling', 'cool off', 'app', 'cancel', 'exit', 'lsp', 'dlg', 'privacy', 'consent'],
  },
  {
    id: 'RBI-BUREAU-2026',
    category: 'rbi_rule',
    title: '4-Times-Monthly Credit Bureau Reporting (From Jul 2026)',
    titleHi: 'मासिक 4 बार क्रेडिट ब्यूरो रिपोर्टिंग (जुलाई 2026 से)',
    content:
      'From 1 Jul 2026, lenders report credit data to bureaus (CIBIL, Experian, Equifax, CRIF) on four reference dates each month: 9th, 16th, 23rd, and month-end (often termed weekly reporting). Score updates reflect within days of these cycles.',
    sourceName: 'RBI Credit Information Reporting Revision',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2026-07-01',
    confidence: 'M',
    keywords: ['cibil', 'credit score', 'bureau', 'weekly', 'report', 'enquiry', '9th', '16th'],
  },
  {
    id: 'RBI-GOLD-LTV-2026',
    category: 'rbi_rule',
    title: 'Gold Loan Tiered LTV Caps (Apr 2026)',
    titleHi: 'गोल्ड लोन स्तरीय LTV सीमा (अप्रैल 2026)',
    content:
      'From April 2026, RBI tiered gold-loan Loan-to-Value (LTV) ceilings apply: up to 85% for loans <= ₹2.5 lakh; 80% for loans > ₹2.5 lakh to ₹5 lakh; and 75% above ₹5 lakh. LTV compliance must be monitored continuously, creating margin-call / auction risk on bullet-repayment loans when accrued interest pushes LTV upward or gold prices dip.',
    sourceName: 'RBI Gold Collateral Lending Directions (Apr 2026)',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2026-04-01',
    confidence: 'M',
    keywords: ['gold', 'ltv', 'bullet', 'auction', '85%', '80%', '75%', 'jewelry'],
  },
  {
    id: 'RBI-DOCS-RETURN-2023',
    category: 'rbi_rule',
    title: 'Return of Property Documents Within 30 Days (₹5,000/day Compensation)',
    titleHi: '30 दिनों के भीतर प्रॉपर्टी दस्तावेज़ वापसी (₹5,000/दिन मुआवजा)',
    content:
      'Lenders must release all original movable/immovable property documents and remove registry charges (CERSAI) within 30 days after full repayment/settlement. Any lender-attributable delay mandates ₹5,000 per day compensation paid to the borrower.',
    sourceName: 'RBI Responsible Lending Conduct — Release of Property Documents',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2023-12-01',
    confidence: 'H',
    keywords: ['property', 'document', 'noc', 'cersai', '30 days', '5000', 'title deed', 'closure'],
  },
  {
    id: 'RBI-FREEAI-2025',
    category: 'rbi_rule',
    title: 'RBI FREE-AI Framework Principles (Aug 2025)',
    content:
      'RBI FREE-AI Committee (Aug 2025) recommends seven principles for AI in finance: Trust is the Foundation, People First, Innovation over Restraint, Fairness & Equity, Accountability, Understandable by Design, and Safety/Resilience/Sustainability. LOANLY follows these voluntarily by disclosing AI usage, separating deterministic math from LLM text, logging evidence IDs, and prohibiting financial advice claims.',
    sourceName: 'RBI FREE-AI Framework',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2025-08-01',
    confidence: 'M',
    keywords: ['ai', 'free-ai', 'ethics', 'bias', 'fairness', 'explainable', 'transparency'],
  },
  {
    id: 'GLOSSARY-APR-IRR',
    category: 'glossary',
    title: 'APR (Nominal vs Effective Annual) & Flat vs Reducing Balance',
    content:
      'APR measures the true annual cost of credit including interest and upfront fees (processing fee, 18% GST, mandatory insurance) via Internal Rate of Return (IRR) of net disbursed cash vs the EMI stream. Example: ₹5,00,000 at 12% for 36 months with 1.5% fee + 18% GST yields 13.25% nominal APR (monthly IRR x 12) or 14.08% effective annual APR ((1+r_m)^12 - 1). A "flat" rate quotes interest on original principal throughout tenure, making a 9% flat rate roughly ~16.5–17.2% reducing balance APR.',
    sourceName: 'RBI KFS APR Methodology & LOANLY Engine Spec',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2026-12-25',
    confidence: 'H',
    keywords: ['apr', 'irr', 'xirr', 'flat', 'reducing', 'effective', 'nominal', 'gst', 'processing fee'],
  },
  {
    id: 'GLOSSARY-BENCHMARKS',
    category: 'glossary',
    title: 'Indian Lending Benchmarks: EBLR / RLLR / BRLLR / RBLR vs MCLR',
    content:
      'External Benchmarks (EBLR at SBI/ICICI, RLLR at PNB/Canara, BRLLR at BoB, RBLR at Indian Bank/BoI) link retail floating rates directly to the RBI Repo Rate (6.00% as of 4 Dec 2026) plus a borrower spread, resetting typically every 3 months. MCLR (Marginal Cost of Funds Lending Rate) is an internal bank benchmark resetting every 6–12 months that passes rate changes slower.',
    sourceName: 'RBI External Benchmark Lending Rate Guidelines',
    sourceUrl: 'https://www.rbi.org.in/',
    asOfDate: '2026-12-25',
    confidence: 'H',
    keywords: ['eblr', 'rllr', 'brllr', 'rblr', 'mclr', 'benchmark', 'spread', 'repo'],
  },
  {
    id: 'GLOSSARY-TAX-IN',
    category: 'glossary',
    title: 'Indian Loan Tax Deductions (Sec 24b, 80C, 80E) & Prepay vs Invest',
    content:
      'Under India Income Tax Act (Old Regime), self-occupied home loans offer up to ₹2,00,000/yr interest deduction under Section 24(b) and ₹1,50,000/yr principal under Section 80C. Education loans allow full interest deduction for up to 8 years under Section 80E (no upper cap). Personal and car loans give zero personal tax deduction unless used for verifiable business/asset improvement. Compare prepayment guaranteed post-tax savings against risky market returns.',
    sourceName: 'Income Tax Act Reference (General Educational Context)',
    sourceUrl: 'https://www.incometax.gov.in/',
    asOfDate: '2026-12-25',
    confidence: 'H',
    keywords: ['tax', '24b', '80c', '80e', 'deduction', 'invest', 'mutual fund', 'sip', 'prepay'],
  },
];

export function buildAllKnowledgeSnippets(): KnowledgeSnippet[] {
  const macroSnippets: KnowledgeSnippet[] = MACRO_SNAPSHOT_DEC_2026.map((m) => ({
    id: m.id,
    category: 'macro',
    title: `${m.label}: ${m.value}`,
    content: `${m.label} is ${m.value} (effective ${m.effectiveDate}). ${m.impactNote}`,
    sourceName: m.sourceName,
    sourceUrl: m.sourceUrl,
    asOfDate: m.effectiveDate,
    confidence: m.confidence,
    keywords: [m.label.toLowerCase(), 'repo', 'rbi', 'inflation', 'cpi', 'gdp', 'hike', '2026'],
  }));

  const bmSnippets: KnowledgeSnippet[] = BENCHMARK_SNAPSHOTS.map((b) => ({
    id: b.id,
    category: 'benchmark',
    title: `${b.bank} — ${b.benchmarkName}: ${b.valuePct !== null ? `${b.valuePct}%` : 'N/A'}`,
    content: `${b.bank} ${b.benchmarkName} is ${b.valuePct ?? 'Data not available'}% effective ${b.effectiveFrom}. ${b.note} [Confidence: ${b.confidence}]`,
    sourceName: `${b.bank} (${b.sourceType})`,
    sourceUrl: b.sourceUrl || 'https://www.rbi.org.in/',
    asOfDate: b.effectiveFrom,
    confidence: b.confidence,
    keywords: [b.bank.toLowerCase(), b.benchmarkName.toLowerCase(), 'benchmark', 'rate', 'eblr', 'rllr', 'mclr'],
  }));

  const productSnippets: KnowledgeSnippet[] = MARKET_PRODUCTS.map((p) => ({
    id: `PROD-${p.id.toUpperCase()}`,
    category: 'product',
    title: `${p.bank} ${p.productName} (${p.categoryLabel})`,
    content:
      `${p.bank} ${p.productName} (${p.categoryLabel}, ${p.rateType}): ` +
      `rate range ${p.rateMinPct !== null ? `${p.rateMinPct}%` : 'N/A'}${p.rateMaxPct !== null ? `–${p.rateMaxPct}%` : '+'} p.a.` +
      `${p.benchmark ? ` linked to ${p.benchmark}` : ''}. Processing fee: ${p.processingFeeText ?? 'Data not available'}. ` +
      `Foreclosure: ${p.foreclosureText ?? 'Check KFS'}. Effective/seen: ${p.asOfDate} [Confidence: ${p.confidence}].` +
      `${p.conflictNote ? ` Conflict note: ${p.conflictNote}` : ''} Always verify on the bank's own page.`,
    sourceName: p.sourceName,
    sourceUrl: p.sourceUrl || 'https://www.rbi.org.in/',
    asOfDate: p.asOfDate,
    confidence: p.confidence,
    keywords: [
      p.bank.toLowerCase(),
      p.category.toLowerCase(),
      p.categoryLabel.toLowerCase(),
      p.productName.toLowerCase(),
      p.rateType,
      'interest',
      'rate',
      'fee',
    ],
  }));

  return [...RBI_AND_GLOSSARY_SNIPPETS, ...macroSnippets, ...bmSnippets, ...productSnippets];
}

export const ALL_KNOWLEDGE_SNIPPETS = buildAllKnowledgeSnippets();
