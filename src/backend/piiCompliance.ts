/**
 * RBI PII Compliance Layer
 * Ensures handling of personal data complies with RBI guidelines.
 * - No PII stored in client-side logs or third-party analytics
 * - Data minimization: only necessary fields retained
 * - Consent tracking for document processing
 */

export interface PIIConsent {
  userId: string;
  consentGiven: boolean;
  consentTimestamp: number;
  purpose: 'loan_extraction' | 'session_management';
}

const CONSENT_KEY = 'loanwise_pii_consent';

export function recordConsent(userId: string, purpose: PIIConsent['purpose']): void {
  const consent: PIIConsent = {
    userId,
    consentGiven: true,
    consentTimestamp: Date.now(),
    purpose,
  };
  localStorage.setItem(`${CONSENT_KEY}_${userId}`, JSON.stringify(consent));
}

export function hasConsent(userId: string): boolean {
  const raw = localStorage.getItem(`${CONSENT_KEY}_${userId}`);
  if (!raw) return false;
  try {
    const consent: PIIConsent = JSON.parse(raw);
    return consent.consentGiven === true;
  } catch {
    return false;
  }
}

export function sanitizeForLogging(data: Record<string, unknown>): Record<string, unknown> {
  const piiFields = ['name', 'address', 'pan', 'aadhaar', 'email', 'phone', 'dob', 'accountNumber'];
  const sanitized = { ...data };
  for (const field of piiFields) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }
  }
  return sanitized;
}

export function clearUserData(userId: string): void {
  localStorage.removeItem(`${CONSENT_KEY}_${userId}`);
  // Additional cleanup of any cached PII
}
