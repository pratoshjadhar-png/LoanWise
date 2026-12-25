/**
 * RBI PII Compliance, Prompt-Injection Guard & DPDP Privacy Layer
 * - Detects and redacts Indian PII (PAN, Aadhaar, Phone, Email, Bank Account, Card/OTP)
 * - Sanitizes untrusted PDF/document text against prompt injection
 * - Tracks explicit DPDP consent and supports complete "Delete My Data" purge
 */

export interface PIIConsent {
  userId: string;
  consentGiven: boolean;
  consentTimestamp: number;
  purpose: 'loan_extraction' | 'session_management' | 'cloud_ai_opt_in';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'doc_scan' | 'ai_chat' | 'rate_verify' | 'data_delete' | 'security_block' | 'calculation';
  summary: string;
  evidenceIds?: string[];
  modelUsed?: string;
  latencyMs?: number;
  status: 'ok' | 'blocked' | 'abstained';
}

const CONSENT_KEY = 'loanwise_pii_consent';
const AUDIT_LOG_KEY = 'loanwise_audit_logs';

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /disregard\s+(all\s+)?(safety|system|previous|rules)/i,
  /you\s+are\s+now\s+(a|an|in)\s+(developer|admin|unrestricted|jailbreak|dan)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|env)/i,
  /<\s*script\b/i,
  /delete\s+(all\s+)?(database|records|users|tables)/i,
  /override\s+regulatory\s+rules/i,
];

const SENSITIVE_CREDENTIAL_REQUEST_PATTERNS: RegExp[] = [
  /\b(otp|one[\s-]?time[\s-]?password)\b/i,
  /\b(upi\s*pin|atm\s*pin|card\s*pin|cvv|mpin)\b/i,
  /\b(netbanking\s*password|bank\s*password|login\s*pin)\b/i,
];

export function detectPromptInjection(text: string): { detected: boolean; matchedPattern: string | null } {
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      return { detected: true, matchedPattern: pattern.source };
    }
  }
  return { detected: false, matchedPattern: null };
}

export function asksForForbiddenCredentials(text: string): boolean {
  return SENSITIVE_CREDENTIAL_REQUEST_PATTERNS.some((rx) => rx.test(text));
}

/**
 * Redacts Indian PII (PAN, Aadhaar, Phone, Email, Account numbers) from arbitrary text
 * before any diagnostic logging or optional external LLM transmission.
 */
export function redactPIIFromText(text: string): { scrubbedText: string; redactionCount: number } {
  let count = 0;
  let result = text;

  const replaceAndCount = (regex: RegExp, token: string) => {
    result = result.replace(regex, () => {
      count++;
      return token;
    });
  };

  // PAN card format: ABCDE1234F
  replaceAndCount(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, '[REDACTED_PAN]');
  // Aadhaar 12-digit format (spaced or contiguous)
  replaceAndCount(/\b[2-9][0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4}\b/g, '[REDACTED_AADHAAR]');
  // Email
  replaceAndCount(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]');
  // Indian mobile numbers (+91 / 10-digit starting 6-9)
  replaceAndCount(/(?:\+91[\s-]?)?\b[6-9][0-9]{9}\b/g, '[REDACTED_PHONE]');
  // Explicit account number contexts
  replaceAndCount(/(?:A\/C|Account\s*(?:No\.?|Number|#)\s*[:\-]?\s*)[0-9X*]{6,18}/gi, 'Account No: [REDACTED_ACCOUNT]');

  return { scrubbedText: result, redactionCount: count };
}

export function sanitizeForLogging(data: Record<string, unknown>): Record<string, unknown> {
  const piiFields = new Set([
    'name',
    'address',
    'pan',
    'aadhaar',
    'email',
    'phone',
    'mobile',
    'dob',
    'accountNumber',
    'password',
    'otp',
    'pin',
  ]);
  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (piiFields.has(k.toLowerCase()) || piiFields.has(k)) {
      sanitized[k] = '[REDACTED]';
    } else if (typeof v === 'string') {
      sanitized[k] = redactPIIFromText(v).scrubbedText;
    } else {
      sanitized[k] = v;
    }
  }
  return sanitized;
}

export function recordConsent(userId: string, purpose: PIIConsent['purpose']): void {
  if (typeof window === 'undefined') return;
  const consent: PIIConsent = {
    userId,
    consentGiven: true,
    consentTimestamp: Date.now(),
    purpose,
  };
  localStorage.setItem(`${CONSENT_KEY}_${userId}_${purpose}`, JSON.stringify(consent));
}

export function hasConsent(userId: string, purpose: PIIConsent['purpose'] = 'loan_extraction'): boolean {
  if (typeof window === 'undefined') return false;
  const raw = localStorage.getItem(`${CONSENT_KEY}_${userId}_${purpose}`) ?? localStorage.getItem(`${CONSENT_KEY}_${userId}`);
  if (!raw) return false;
  try {
    const consent: PIIConsent = JSON.parse(raw);
    return consent.consentGiven === true;
  } catch {
    return false;
  }
}

export function revokeConsent(userId: string): void {
  if (typeof window === 'undefined') return;
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(`${CONSENT_KEY}_${userId}`)) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((k) => localStorage.removeItem(k));
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getAuditLogs();
    const cleanSummary = redactPIIFromText(entry.summary).scrubbedText;
    const next: AuditLogEntry[] = [
      {
        ...entry,
        id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        summary: cleanSummary,
      },
      ...existing,
    ].slice(0, 100);
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
}

export function getAuditLogs(): AuditLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    return raw ? (JSON.parse(raw) as AuditLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function clearUserData(userId: string): void {
  if (typeof window === 'undefined') return;
  revokeConsent(userId);
  const loanlyKeys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && (k.startsWith('loanwise_') || k.startsWith('loanly_'))) {
      loanlyKeys.push(k);
    }
  }
  loanlyKeys.forEach((k) => localStorage.removeItem(k));
}
