# LOANLY Offer-First Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make LOANLY’s existing offer-inspection route the clear primary journey and make its sample report accurate, explicit, and trustworthy.

**Architecture:** Keep the existing React/Vite app and `/xray` route. Build sample X-Ray results through a small pure helper that uses `DEMO_LENDERS` and `financialEngine.ts`; then update landing/navigation copy and X-Ray presentation without changing real document parsing logic.

**Tech Stack:** React 19, TypeScript, React Router, Vitest, Tailwind CSS v4, existing Framer Motion and design tokens.

**Spec:** `docs/superpowers/specs/2026-12-25-loanly-offer-first-design.md`

## Global Constraints

- Preserve the existing React/TypeScript/Vite app, routes, and dependencies; do not rebuild or add packages.
- All sample monetary calculations come from `calculateLoanBreakdown(DEMO_LENDERS[0].input)`.
- Clearly identify fictional sample lenders and sample results; never represent them as market offers.
- Keep actual document extraction as implemented; do not invent missing uploaded-document values.
- Keep guided analysis at `/analyze` and comparison at `/compare`.
- Changes remain local; do not deploy or push.

## Review Focus

- Sample report math can drift from its loan input — assert sample EMI/APR/net disbursal against the deterministic engine in Task 1.
- A sample could be mistaken for a parsed customer document — assert the explicit source and sample extraction label in Task 1, and render the label in Task 3.
- The homepage CTA could still route users to the profile-first wizard — assert the rendered `/xray` href and offer-first CTA in Task 2.
- The file picker could omit a parser-supported format — assert the accepted formats in Task 3.
- Upload errors or retries could leave the scan stuck — manually exercise an invalid/disguised file, demo, and restart in browser QA in Task 3; verify the error is visible and the busy state clears.

---

### Task 1: Make sample X-Ray results deterministic and explicit

**Files:**
- Create: `src/ai/demoXRayResult.ts`
- Modify: `src/ai/documentPipeline.ts`
- Modify: `src/pages/LoanXRayPage.tsx` (mark the existing sample object to satisfy the new source contract until Task 3 replaces it with the helper)
- Create: `tests/demoXRayResult.test.ts`

**Interfaces:**
- Produces `createDemoXRayResult(): DocumentXRayResult`.
- `DocumentXRayResult.source` is `'document' | 'sample'`; `extractionEngine` includes `'sample_data'`.
- Uploaded parser results use `source: 'document'`; demo results use `source: 'sample'` and `extractionEngine: 'sample_data'`.

- [x] **Step 1: Write a failing test** that calls `createDemoXRayResult()` and asserts `source === 'sample'`, `extractionEngine === 'sample_data'`, and the result’s `computedEmi`, `computedNominalAprPct`, `computedEffectiveAprPct`, `netDisbursed`, and disclosed APR are sourced from `calculateLoanBreakdown(DEMO_LENDERS[0].input)`; assert the sample has an unmistakable sample warning.
- [x] **Step 2: Run** `npm test -- tests/demoXRayResult.test.ts`; expected: FAIL because the helper/source contract does not exist.
- [x] **Step 3: Implement** the source type and pure sample-result builder. Use engine outputs for all calculated fields and explicitly mark synthetic data; do not change upload parsing. Update the current inline sample object’s source/engine fields so the type migration remains compilable; Task 3 will replace that duplicate object with this helper.
- [x] **Step 4: Run** `npm test -- tests/demoXRayResult.test.ts`; expected: PASS.
- [x] **Step 5: Commit** as `fix: derive X-Ray sample metrics from the financial engine`.

### Task 2: Make offer inspection the primary homepage journey

**Files:**
- Modify: `src/pages/LandingPage.tsx`
- Modify: `src/components/ui/NavBar.tsx`
- Create: `tests/offerFirstLanding.test.tsx`

**Interfaces:**
- The homepage’s primary action is a React Router link to `/xray` labeled “Inspect my offer”.
- The global primary action also navigates to `/xray`; `/analyze` stays available as “Guided analysis”.

- [x] **Step 1: Write a failing server-rendered component test** that mounts `LandingPage` and `NavBar` inside `AppProvider` and `MemoryRouter`, then asserts the offer-first hero, both primary `/xray` links (homepage and global navigation), and visible fictional-sample labeling.
- [x] **Step 2: Run** `npm test -- tests/offerFirstLanding.test.tsx`; expected: FAIL because the current hero CTA is profile-first and does not expose the new offer-first copy.
- [x] **Step 3: Implement** the offer-first hero, remove the landing page’s duplicate logo/action bar already provided by `NavBar`, use a compact fictional sample readout, and keep comparison/guided analysis secondary. Replace the date-bound homepage repo banner and nav pill with an evergreen offer-check rail, mark the existing fictional comparison as an illustration, and route its cost CTA to `/xray`.
- [x] **Step 4: Update** the global primary navigation CTA to “Inspect offer” → `/xray`; retain the guided route in mobile navigation.
- [x] **Step 5: Run** `npm test -- tests/offerFirstLanding.test.tsx`; expected: PASS.
- [x] **Step 6: Commit** as `feat: make offer inspection the primary LOANLY journey`.

### Task 3: Clarify and harden the X-Ray upload/report UI

**Files:**
- Modify: `src/pages/LoanXRayPage.tsx`
- Create: `tests/loanXRayPage.test.tsx`

**Interfaces:**
- `LoanXRayPage` consumes `createDemoXRayResult()` for the demo action.
- `source === 'sample'` is visibly labeled as a fictional sample; `source === 'document'` is labeled as an uploaded document.

- [ ] **Step 1: Write a failing server-rendered component test** for the empty upload state that asserts the picker accepts PDF, PNG, JPG/JPEG, TXT, CSV, and Markdown files and the sample action remains available.
- [ ] **Step 2: Run** `npm test -- tests/loanXRayPage.test.tsx`; expected: FAIL because the current picker only accepts PDFs.
- [ ] **Step 3: Implement** matching `accept` formats, inline accessible upload errors, a real (non-delayed) sample action, visible source/provenance labels, distinct extracted/calculated APR fields, and an intrinsic responsive report grid using the existing visual tokens.
- [ ] **Step 4: Run** `npm test -- tests/loanXRayPage.test.tsx`; expected: PASS.
- [ ] **Step 5: Perform browser QA** at 1440px, 820px, and 390px: open the homepage, activate “Inspect my offer”, try the sample report, start a new scan, and upload a disguised/invalid PDF. Expected: route works, sample provenance is visible, no horizontal overflow, the inline error appears, and the page is usable again after failure.
- [ ] **Step 6: Run** `npm test -- --run`, `npx tsc --noEmit -p tsconfig.app.json`, `npm run lint`, and `npm run build`; expected: all pass.
- [ ] **Step 7: Commit** as `fix: clarify and harden the Loan X-Ray report`.
