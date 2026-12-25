/**
 * LOANLY Multi-Model AI Provider Abstraction & Telemetry Layer
 * - Zero API keys in frontend code: browser calls route via `/api/*` backend proxy.
 * - Supports task-based routing (chat, extraction, classification, translation, summarization),
 *   timeouts, retries, fallback ordering, cost/token/latency tracking, and local grounded fallback.
 */

export type ProviderId = 'local_grounded' | 'gemini' | 'openai' | 'anthropic' | 'huggingface';
export type AITaskType =
  | 'loan_assistant'
  | 'document_extraction'
  | 'clause_classification'
  | 'translation'
  | 'summarization';

export interface ProviderTelemetryEntry {
  id: string;
  timestamp: string;
  task: AITaskType;
  provider: ProviderId;
  model: string;
  latencyMs: number;
  estimatedTokens: number;
  estimatedCostInr: number;
  status: 'success' | 'fallback' | 'error';
  note?: string;
}

export interface ProviderStatusInfo {
  id: ProviderId;
  displayName: string;
  configured: boolean;
  defaultModel: string;
  role: string;
  privacyNote: string;
}

const TELEMETRY_STORAGE_KEY = 'loanly_ai_telemetry';
const CONFIG_STORAGE_KEY = 'loanly_ai_provider_config';

export interface AIProviderRuntimeConfig {
  preferredOrder: ProviderId[];
  cloudAiEnabled: boolean;
  timeoutMs: number;
  maxRetries: number;
}

const DEFAULT_CONFIG: AIProviderRuntimeConfig = {
  preferredOrder: ['gemini', 'openai', 'anthropic', 'local_grounded'],
  cloudAiEnabled: false, // Privacy-first default: requires explicit backend availability + consent
  timeoutMs: 12000,
  maxRetries: 1,
};

export function getAIProviderConfig(): AIProviderRuntimeConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function setAIProviderConfig(update: Partial<AIProviderRuntimeConfig>): AIProviderRuntimeConfig {
  const next = { ...getAIProviderConfig(), ...update };
  if (typeof window !== 'undefined') {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function recordAITelemetry(entry: Omit<ProviderTelemetryEntry, 'id' | 'timestamp'>): void {
  if (typeof window === 'undefined') return;
  try {
    const list = getAITelemetry();
    const next: ProviderTelemetryEntry[] = [
      {
        ...entry,
        id: `AI-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
      },
      ...list,
    ].slice(0, 60);
    localStorage.setItem(TELEMETRY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getAITelemetry(): ProviderTelemetryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TELEMETRY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProviderTelemetryEntry[]) : [];
  } catch {
    return [];
  }
}

export async function fetchBackendProviderStatus(): Promise<{
  backendReachable: boolean;
  providers: ProviderStatusInfo[];
}> {
  const localFallback: ProviderStatusInfo[] = [
    {
      id: 'local_grounded',
      displayName: 'LOANLY Deterministic RAG + Engine',
      configured: true,
      defaultModel: 'hybrid-rag-v2 + financial-engine-v2',
      role: 'Zero-hallucination math, RBI rule grounding, PDF.js parser',
      privacyNote: '100% on-device; zero external transmission.',
    },
    {
      id: 'gemini',
      displayName: 'Google Gemini (Backend Proxy)',
      configured: false,
      defaultModel: 'gemini-3.8-flash',
      role: 'Multimodal KFS/PDF extraction & reasoning',
      privacyNote: 'Requires server-side GEMINI_API_KEY + user consent.',
    },
    {
      id: 'openai',
      displayName: 'OpenAI (Backend Proxy)',
      configured: false,
      defaultModel: 'gpt-4o-mini',
      role: 'Fallback conversational reasoning & clause synthesis',
      privacyNote: 'Requires server-side OPENAI_API_KEY + user consent.',
    },
    {
      id: 'anthropic',
      displayName: 'Anthropic Claude (Backend Proxy)',
      configured: false,
      defaultModel: 'claude-sonnet-4-5',
      role: 'Complex contract clause review fallback',
      privacyNote: 'Requires server-side ANTHROPIC_API_KEY + user consent.',
    },
  ];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { backendReachable: false, providers: localFallback };
    const data = await res.json();
    if (Array.isArray(data.providers)) {
      return {
        backendReachable: true,
        providers: [localFallback[0], ...data.providers],
      };
    }
    return { backendReachable: true, providers: localFallback };
  } catch {
    return { backendReachable: false, providers: localFallback };
  }
}

/**
 * Verifies that any monetary or percentage figure appearing in generated prose
 * matches either the deterministic engine outputs or retrieved grounded snippets.
 */
export function verifyNumericClaims(
  text: string,
  allowedNumbers: number[]
): { verified: boolean; unmatchedNumbers: string[] } {
  const matches = text.match(/(?:₹\s?[0-9][0-9,]*(?:\.[0-9]+)?|\b[0-9]+(?:\.[0-9]+)?\s?%)/g) ?? [];
  const normalizedAllowed = new Set(allowedNumbers.map((n) => Math.round(n)));
  const unmatched: string[] = [];

  for (const raw of matches) {
    const cleaned = Number(raw.replace(/[₹,\s%]/g, ''));
    if (!Number.isFinite(cleaned)) continue;
    const isPercent = raw.includes('%');
    const found = isPercent
      ? allowedNumbers.some((a) => Math.abs(a - cleaned) < 0.06)
      : normalizedAllowed.has(Math.round(cleaned)) ||
        allowedNumbers.some((a) => Math.abs(a - cleaned) <= 2);
    if (!found) {
      unmatched.push(raw);
    }
  }

  return {
    verified: unmatched.length === 0,
    unmatchedNumbers: unmatched,
  };
}
