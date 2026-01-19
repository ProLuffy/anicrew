// Robust HTTP client with retry logic for Bilibili API scraping

const DEFAULT_HEADERS = {
  'Referer': 'https://www.bilibili.com',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  'Origin': 'https://www.bilibili.com',
};

const TIMEOUT_MS = 10000; // 10 seconds
const MAX_RETRIES = 3;
const RETRY_DELAYS = [1000, 2000, 4000]; // Exponential backoff: 1s, 2s, 4s

interface FetchOptions extends RequestInit {
  timeout?: number;
  retries?: number;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url: string, options: RequestInit, timeout: number): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export async function fetchWithRetry(
  url: string,
  options: FetchOptions = {}
): Promise<Response> {
  const { timeout = TIMEOUT_MS, retries = MAX_RETRIES, ...fetchOptions } = options;

  // Merge default headers with custom headers
  const headers = {
    ...DEFAULT_HEADERS,
    ...(fetchOptions.headers || {}),
  };

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetchWithTimeout(
        url,
        { ...fetchOptions, headers },
        timeout
      );

      // If 4xx error, don't retry (client error)
      if (response.status >= 400 && response.status < 500) {
        return response;
      }

      // If 5xx error, retry
      if (response.status >= 500 && attempt < retries) {
        lastError = new Error(`Server error: ${response.status}`);
        await sleep(RETRY_DELAYS[attempt] || 4000);
        continue;
      }

      // Success or final attempt
      return response;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Check if it's an abort error (timeout)
      const isTimeout = lastError.name === 'AbortError' || lastError.message.includes('aborted');

      // Don't retry on last attempt
      if (attempt >= retries) {
        break;
      }

      // Retry on network errors and timeouts
      await sleep(RETRY_DELAYS[attempt] || 4000);
    }
  }

  // All retries exhausted
  throw new Error(
    `Failed to fetch ${url} after ${retries + 1} attempts: ${lastError?.message || 'Unknown error'}`
  );
}
