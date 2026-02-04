const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class RateLimiter {
  private readonly minIntervalMs: number;
  private nextAllowedTime: number;
  private queue: Promise<unknown>;

  constructor(maxRequestsPerSecond: number) {
    const safeRps = Number.isFinite(maxRequestsPerSecond) && maxRequestsPerSecond > 0 ? maxRequestsPerSecond : 5;
    this.minIntervalMs = Math.ceil(1000 / safeRps);
    this.nextAllowedTime = Date.now();
    this.queue = Promise.resolve();
  }

  schedule<T>(fn: () => Promise<T>): Promise<T> {
    const run = async () => {
      const now = Date.now();
      const waitMs = Math.max(0, this.nextAllowedTime - now);
      if (waitMs > 0) {
        await sleep(waitMs);
      }
      const result = await fn();
      this.nextAllowedTime = Date.now() + this.minIntervalMs;
      return result;
    };

    const scheduled = this.queue.then(run, run) as Promise<T>;
    this.queue = scheduled.catch(() => undefined);
    return scheduled;
  }
}
