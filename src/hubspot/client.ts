import { RateLimiter } from "../utils/rateLimiter";
import { withRetry } from "../utils/retry";
import type { Logger } from "../utils/logger";

export type HubSpotErrorCode =
  | "AUTH_ERROR"
  | "RATE_LIMIT"
  | "TRANSIENT"
  | "VALIDATION"
  | "NOT_FOUND"
  | "AMBIGUOUS_MATCH";

export class HubSpotError extends Error {
  code: HubSpotErrorCode;
  status?: number;
  details?: unknown;

  constructor(code: HubSpotErrorCode, message: string, status?: number, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export interface HubSpotClientOptions {
  token: string;
  baseUrl?: string;
  maxRequestsPerSecond?: number;
  allowWrites?: boolean;
  logger?: Logger;
}

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  readOnly?: boolean;
  allowRetry?: boolean;
  idempotencyKey?: string;
}

export class HubSpotClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly limiter: RateLimiter;
  private readonly allowWrites: boolean;
  private readonly logger?: Logger;

  constructor(options: HubSpotClientOptions) {
    this.token = options.token;
    this.baseUrl = options.baseUrl ?? "https://api.hubapi.com";
    this.limiter = new RateLimiter(options.maxRequestsPerSecond ?? 8);
    this.allowWrites = options.allowWrites ?? false;
    this.logger = options.logger;
  }

  async get<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>("GET", path, { ...options, readOnly: true });
  }

  async post<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>("POST", path, options);
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const readOnly = options.readOnly ?? method === "GET" || method === "HEAD";
    if (!readOnly && !this.allowWrites) {
      throw new HubSpotError("VALIDATION", "Writes are disabled. Set HAL_ALLOW_WRITES=true to enable.");
    }

    const url = new URL(path, this.baseUrl);
    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value === undefined) continue;
        url.searchParams.append(key, String(value));
      }
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json"
    };
    if (options.idempotencyKey) {
      headers["Idempotency-Key"] = options.idempotencyKey;
    }

    const doRequest = async () => {
      this.logger?.debug("HubSpot request", { method, path: url.pathname });
      const response = await this.limiter.schedule(() =>
        fetch(url.toString(), {
          method,
          headers,
          body: options.body ? JSON.stringify(options.body) : undefined
        })
      );

      if (!response.ok) {
        const details = await safeParseJson(response);
        throw mapHubSpotError(response.status, details, response.statusText);
      }

      return (await safeParseJson(response)) as T;
    };

    const allowRetry = options.allowRetry ?? readOnly;
    if (!allowRetry) {
      return doRequest();
    }

    return withRetry(doRequest, {
      attempts: 3,
      baseDelayMs: 500,
      shouldRetry: (error) => {
        if (error instanceof HubSpotError) {
          return error.code === "RATE_LIMIT" || error.code === "TRANSIENT";
        }
        return false;
      },
      onRetry: (error, attempt, delay) => {
        this.logger?.warn("Retrying HubSpot request", {
          attempt,
          delay,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    });
  }
}

async function safeParseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function mapHubSpotError(status: number, details: unknown, statusText: string): HubSpotError {
  if (status === 401 || status === 403) {
    return new HubSpotError("AUTH_ERROR", "HubSpot authentication failed", status, details);
  }
  if (status === 404) {
    return new HubSpotError("NOT_FOUND", "HubSpot resource not found", status, details);
  }
  if (status === 429) {
    return new HubSpotError("RATE_LIMIT", "HubSpot rate limit exceeded", status, details);
  }
  if (status >= 500) {
    return new HubSpotError("TRANSIENT", `HubSpot server error: ${statusText}`, status, details);
  }
  return new HubSpotError("VALIDATION", `HubSpot request failed: ${statusText}`, status, details);
}
