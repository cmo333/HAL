import { createHash } from "crypto";

export interface IdempotencyKeyInput {
  namespace: string;
  values: Record<string, unknown>;
}

export function buildIdempotencyKey(input: IdempotencyKeyInput): string {
  const payload = stableStringify({
    namespace: input.namespace,
    values: input.values
  });
  return createHash("sha256").update(payload).digest("hex");
}

export function stableStringify(value: unknown): string {
  if (value === undefined) {
    return "null";
  }
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const entries = keys.map((key) => `"${key}":${stableStringify(obj[key])}`);
  return `{${entries.join(",")}}`;
}
