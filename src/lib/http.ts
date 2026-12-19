export interface ParsedApiResult<T = unknown> {
  response: Response;
  data: T | null;
  rawText: string;
}

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

function isRateLimitText(text: string): boolean {
  return /rate\s*(limit|exceeded)|too\s*many\s*requests/i.test(text);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchApiJson<T = Record<string, unknown>>(
  input: RequestInfo | URL,
  init?: RequestInit,
  maxRetries = 2
): Promise<ParsedApiResult<T>> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(input, init);
      const rawText = await response.text();
      let data: T | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as T;
        } catch {
          data = null;
        }
      }

      const rateLimited =
        RETRYABLE_STATUSES.has(response.status) ||
        (!response.ok && isRateLimitText(rawText));

      if (rateLimited && attempt < maxRetries) {
        const retryAfterHeader = response.headers.get('retry-after');
        const retrySeconds = retryAfterHeader ? Number(retryAfterHeader) : NaN;
        const delayMs =
          !Number.isNaN(retrySeconds) && retrySeconds > 0
            ? Math.min(retrySeconds * 1000, 1800)
            : 400 * (attempt + 1);
        await wait(delayMs);
        continue;
      }

      return { response, data, rawText };
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await wait(400 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('নেটওয়ার্ক সংযোগে সমস্যা হয়েছে।');
}

export function formatFriendlyApiError(
  status: number,
  payloadError: unknown,
  rawText: string,
  fallbackMessage: string
): string {
  if (typeof payloadError === 'string' && payloadError.trim()) {
    if (isRateLimitText(payloadError)) {
      return 'সার্ভার এই মুহূর্তে ব্যস্ত রয়েছে। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।';
    }
    return payloadError.trim();
  }
  if (status === 429 || isRateLimitText(rawText)) {
    return 'সার্ভার এই মুহূর্তে ব্যস্ত রয়েছে। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।';
  }
  if (status >= 500) {
    return 'সার্ভার সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
  }
  return fallbackMessage;
}
