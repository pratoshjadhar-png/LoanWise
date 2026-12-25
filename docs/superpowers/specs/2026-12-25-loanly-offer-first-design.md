# LOANLY Offer-First Design

## Intent

Make LOANLY feel distinct by centering it on the document a borrower already has: a sanction letter, Key Fact Statement, or loan agreement. The product should lead with evidence and transparent recalculation—not a generic lender comparison or a profile questionnaire.

## Goals

- Make **Inspect my offer** the homepage’s primary action and point it to the existing `/xray` route.
- Present a compact, editorial report preview that separates document/sample terms, engine-calculated figures, and items the borrower should verify.
- Label every fictional example as a sample; do not present sample lenders or values as market offers.
- Make the X-Ray page’s sample report mathematically consistent with `financialEngine.ts` and distinguish sample data from uploaded-document extraction.
- Keep the page responsive and aligned with LOANLY’s existing Radiograph & Ledger palette and type system.

## Non-goals

- Rebuild the React/Vite app, add dependencies, add routes, or introduce a new backend or market-data source.
- Make lender rankings, claims about real offers, or new financial/legal determinations.
- Remove the existing guided `/analyze`, comparison, or directory journeys.
- Deploy, publish, or push changes.

## Approaches considered

1. **Offer-first entry using the existing X-Ray route (chosen):** adjust the homepage and global CTA, then make the X-Ray sample/report honest and responsive. This reuses working code and directly addresses the intended differentiator.
2. **Add a new offer-intake wizard:** rejected because `/analyze` already has a profile-first wizard and a new path would duplicate it before fixing the current journey.
3. **Lead with a rates directory or lender comparison:** rejected because it keeps LOANLY in the crowded comparison category and would need verified external offer data.

## Design

The homepage hero will say, in substance, “Bring us the offer you already have. We’ll show the math, the evidence, what’s uncertain, and what to ask next.” Its primary CTA opens `/xray`; comparison and guided analysis remain secondary. The hero’s right-hand panel will be a clearly marked fictional sample readout, not a claim about a real bank. The existing global navigation will use the same offer-inspection primary action.

The X-Ray demo will be generated from the existing Apex fictional `LoanInput` through `calculateLoanBreakdown`. The result model will carry an explicit source (`sample` or `document`) and a sample extraction-engine label. The report will name calculated figures separately from values read from the document. Upload errors will appear inline, and the file picker will match the formats the parser accepts.

## Constraints and builder calls

- Keep the existing design tokens, typography, routes, and libraries.
- Keep `financialEngine.ts` as the source of truth for money calculations.
- Preserve actual document parsing behavior; do not guess missing uploaded-document fields.
- Remove or relabel only the misleading fictional/demo presentation touched by this change.
- Keep the work local on a feature branch; no deployment or push.

## Acceptance criteria

- Homepage primary and global primary actions navigate to `/xray`; `/analyze` and `/compare` remain available.
- Homepage and X-Ray sample content is visibly labeled fictional/sample.
- Sample EMI, nominal/effective APR, and net disbursal derive from the engine rather than duplicated constants.
- Uploaded and sample results are visibly distinguishable; upload errors are inline and loading always ends.
- Targeted tests, full test suite, typecheck, lint, and build pass; desktop/tablet/mobile route and demo checks are performed if browser QA is available.
