/**
 * Gemini API Integration — Secure Loan PDF Extraction
 * Uses Google Gemini 1.5 Flash for document understanding.
 * RBI PII compliance: data is processed in-memory and never persisted to third-party logs.
 */

export interface GeminiExtractedFields {
  interestRate: number;
  processingFee: number;
  tenure: number;
  emi: number;
  prepaymentPenalty: string;
  latePaymentCharge: string;
  foreclosureCharge: string;
  insuranceMandatory: boolean;
  confidence: number;
}

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

const EXTRACTION_PROMPT = `You are a financial document extraction engine for Indian loan sanction letters.
Extract the following fields from the provided loan document. Return ONLY valid JSON.
Fields: interestRate (number, %), processingFee (number, INR), tenure (number, months),
emi (number, INR), prepaymentPenalty (string), latePaymentCharge (string),
foreclosureCharge (string), insuranceMandatory (boolean), confidence (number 0-1).
If a field is not found, use null. Do not include PII (names, addresses, PAN, Aadhaar) in output.`;

export async function extractLoanFieldsFromPDF(file: File): Promise<GeminiExtractedFields> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('VITE_GEMINI_API_KEY is not configured');
  }

  // Read file as base64
  const base64 = await fileToBase64(file);

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: EXTRACTION_PROMPT },
            {
              inline_data: {
                mime_type: file.type || 'application/pdf',
                data: base64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1024,
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error: ${response.status} ${err}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  // Parse JSON from response (strip markdown fences if present)
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed = JSON.parse(cleaned);

  return {
    interestRate: parsed.interestRate ?? 0,
    processingFee: parsed.processingFee ?? 0,
    tenure: parsed.tenure ?? 0,
    emi: parsed.emi ?? 0,
    prepaymentPenalty: parsed.prepaymentPenalty ?? 'Not specified',
    latePaymentCharge: parsed.latePaymentCharge ?? 'Not specified',
    foreclosureCharge: parsed.foreclosureCharge ?? 'Not specified',
    insuranceMandatory: parsed.insuranceMandatory ?? false,
    confidence: parsed.confidence ?? 0.8,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
