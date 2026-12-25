-- ============================================================================
-- LOANLY / LoanWise PostgreSQL + pgvector Schema
-- Aligned with Specification Appendix 13.1 & Dec 2026 RBI Data Model
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Financial Institutions / Lenders
CREATE TABLE IF NOT EXISTS banks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    lender_type     TEXT NOT NULL CHECK (lender_type IN ('public', 'private', 'nbfc', 'hfc', 'sfb', 'coop')),
    website_url     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Standardized Loan Categories (All 10 categories)
CREATE TABLE IF NOT EXISTS loan_categories (
    id              TEXT PRIMARY KEY, -- 'personal' | 'home' | 'car' | 'two_wheeler' | 'education' | 'business_msme' | 'gold' | 'lap' | 'las' | 'agriculture'
    name            TEXT NOT NULL,
    description     TEXT,
    is_collateral_required BOOLEAN NOT NULL DEFAULT FALSE
);

-- 3. Benchmark Snapshots (Repo, EBLR, RLLR, BRLLR, RBLR, MCLR)
CREATE TABLE IF NOT EXISTS benchmark_snapshots (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_id         UUID REFERENCES banks(id) ON DELETE CASCADE,
    benchmark_name  TEXT NOT NULL, -- 'REPO' | 'EBLR' | 'RLLR' | 'BRLLR' | 'RBLR' | 'MCLR_1Y' | 'MCLR_2Y'
    value_pct       NUMERIC(6, 3) NOT NULL,
    effective_from  DATE NOT NULL,
    source_type     TEXT NOT NULL CHECK (source_type IN ('rbi', 'bank_site', 'nse_filing', 'aggregator')),
    source_url      TEXT,
    confidence      CHAR(1) NOT NULL CHECK (confidence IN ('H', 'M', 'L')),
    retrieved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_benchmark_bank_date ON benchmark_snapshots(bank_id, effective_from DESC);

-- 4. Loan Products (Exact decimal precision; NULL for unverified fields)
CREATE TABLE IF NOT EXISTS loan_products (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_id             UUID NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
    category_id         TEXT NOT NULL REFERENCES loan_categories(id),
    product_name        TEXT NOT NULL,
    rate_min_pct        NUMERIC(6, 3),
    rate_max_pct        NUMERIC(6, 3),
    rate_type           TEXT NOT NULL CHECK (rate_type IN ('floating', 'fixed', 'hybrid')),
    benchmark           TEXT, -- NULL if fixed
    spread_min_pct      NUMERIC(6, 3),
    spread_max_pct      NUMERIC(6, 3),
    reset_freq_months   INTEGER,
    proc_fee_pct        NUMERIC(6, 3),
    proc_fee_flat_inr   NUMERIC(12, 2),
    proc_fee_min_inr    NUMERIC(12, 2),
    proc_fee_max_inr    NUMERIC(12, 2),
    gst_pct             NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    insurance_note      TEXT,
    foreclosure_fee     TEXT,
    prepay_fee          TEXT,
    late_fee_rule       TEXT,
    collateral_required BOOLEAN NOT NULL DEFAULT FALSE,
    collateral_type     TEXT,
    min_amount_inr      NUMERIC(14, 2),
    max_amount_inr      NUMERIC(14, 2),
    min_tenure_months   INTEGER,
    max_tenure_months   INTEGER,
    age_min             INTEGER,
    age_max             INTEGER,
    income_min_inr      NUMERIC(12, 2),
    score_min           INTEGER,
    application_url     TEXT,
    source_url          TEXT,
    source_name         TEXT,
    source_type         TEXT NOT NULL CHECK (source_type IN ('rbi', 'bank_site', 'nse_filing', 'aggregator')),
    effective_date      DATE,
    retrieved_at        DATE NOT NULL,
    verified_at         DATE,
    confidence          CHAR(1) NOT NULL CHECK (confidence IN ('H', 'M', 'L')),
    verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'conflict', 'stale', 'no_data')),
    data_version        INTEGER NOT NULL DEFAULT 1,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_bank ON loan_products(category_id, bank_id);
CREATE INDEX IF NOT EXISTS idx_products_verification ON loan_products(verification_status, confidence);

-- 5. Product Fee Schedule (Versioned itemization)
CREATE TABLE IF NOT EXISTS product_fee_schedule (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id      UUID NOT NULL REFERENCES loan_products(id) ON DELETE CASCADE,
    fee_type        TEXT NOT NULL, -- 'processing' | 'documentation' | 'valuation' | 'cersai' | 'conversion' | 'stamp_duty'
    amount_inr      NUMERIC(12, 2),
    pct_of_loan     NUMERIC(6, 3),
    gst_applicable  BOOLEAN NOT NULL DEFAULT TRUE,
    effective_date  DATE NOT NULL,
    promo_expiry    DATE
);

-- 6. Eligibility Criteria
CREATE TABLE IF NOT EXISTS eligibility_criteria (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id      UUID NOT NULL REFERENCES loan_products(id) ON DELETE CASCADE,
    criteria_type   TEXT NOT NULL, -- 'employment' | 'credit_score' | 'age' | 'institution_tier'
    criteria_value  TEXT NOT NULL
);

-- 7. RAG Documents & Embeddings (RBI circulars, KFS templates, bank PDFs)
CREATE TABLE IF NOT EXISTS loan_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_id         UUID REFERENCES banks(id) ON DELETE SET NULL,
    category_id     TEXT REFERENCES loan_categories(id),
    doc_type        TEXT NOT NULL CHECK (doc_type IN ('rbi_circular', 'bank_rate_card', 'kfs_template', 'glossary', 'user_upload')),
    title           TEXT NOT NULL,
    source_url      TEXT,
    as_of_date      DATE,
    content_text    TEXT NOT NULL,
    confidence      CHAR(1) NOT NULL DEFAULT 'H',
    retrieved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vectors (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id     UUID NOT NULL REFERENCES loan_documents(id) ON DELETE CASCADE,
    chunk_index     INTEGER NOT NULL,
    chunk_text      TEXT NOT NULL,
    metadata_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
    embedding       vector(1536) -- Compatible with OpenAI text-embedding-3-small / Gemini embeddings
);

CREATE INDEX IF NOT EXISTS idx_vectors_doc_id ON vectors(document_id);

-- 8. Users & DPDP Privacy Consent
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_uid    TEXT UNIQUE,
    email           TEXT UNIQUE,
    dpdp_consent_at TIMESTAMPTZ,
    preferred_lang  TEXT NOT NULL DEFAULT 'en',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ -- Soft-delete marker prior to physical purge
);

-- 9. Saved Loans & Comparisons
CREATE TABLE IF NOT EXISTS saved_loans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id      UUID REFERENCES loan_products(id) ON DELETE SET NULL,
    lender_name     TEXT NOT NULL,
    principal_inr   NUMERIC(14, 2) NOT NULL,
    annual_rate_pct NUMERIC(6, 3) NOT NULL,
    tenure_months   INTEGER NOT NULL,
    rate_type       TEXT NOT NULL CHECK (rate_type IN ('floating', 'fixed', 'hybrid')),
    sanction_date   DATE,
    extra_data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Security & AI Verification Audit Logs (PII-scrubbed)
CREATE TABLE IF NOT EXISTS audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_hash      TEXT NOT NULL,
    action_type     TEXT NOT NULL, -- 'doc_scan' | 'ai_chat' | 'rate_verify' | 'data_delete' | 'security_block'
    model_used      TEXT,
    evidence_ids    TEXT[],
    latency_ms      INTEGER,
    status          TEXT NOT NULL,
    metadata_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
