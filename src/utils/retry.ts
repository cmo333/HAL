const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface RetryOptions {
  attempts: number;
  baseDelayMs: number;
  maxDelayMs?: number;
  shouldRetry: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number, nextDelayMs: number) => void;
}

export async function withRetry<T>(fn: () => Promise<T>, options: RetryOptions): Promise<T> {
  const maxDelay = options.maxDelayMs ?? 5000;
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      attempt += 1;
      if (attempt >= options.attempts || !options.shouldRetry(error, attempt)) {
        throw error;
      }
      const exponential = options.baseDelayMs * Math.pow(2, attempt - 1);
      const jitter = Math.random() * options.baseDelayMs;
      const delay = Math.min(maxDelay, exponential + jitter);
      if (options.onRetry) {
        options.onRetry(error, attempt, delay);
      }
      await sleep(delay);
    }
  }
}
