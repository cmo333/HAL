import { describe, expect, it } from "vitest";
import { buildIdempotencyKey } from "../src/utils/idempotency";

describe("idempotency", () => {
  it("creates deterministic keys for same payload", () => {
    const key1 = buildIdempotencyKey({
      namespace: "ticket",
      values: { station_code: "SC-101", billing_id: "778899" }
    });
    const key2 = buildIdempotencyKey({
      namespace: "ticket",
      values: { billing_id: "778899", station_code: "SC-101" }
    });
    expect(key1).toEqual(key2);
  });

  it("creates different keys for different payloads", () => {
    const key1 = buildIdempotencyKey({
      namespace: "ticket",
      values: { station_code: "SC-101", billing_id: "778899" }
    });
    const key2 = buildIdempotencyKey({
      namespace: "ticket",
      values: { station_code: "SC-102", billing_id: "778899" }
    });
    expect(key1).not.toEqual(key2);
  });
});
