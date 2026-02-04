import type { HalIntent } from "../types/hal";

export function classifyIntent(): HalIntent {
  return { name: "unknown", confidence: 0 };
}
