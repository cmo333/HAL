export type HalMode = "AUTO" | "ASSIST" | "ESCALATE";

export interface HalIntent {
  name: string;
  confidence: number;
}

export interface HalAction {
  type: string;
  payload: Record<string, unknown>;
}

export interface HalOutput {
  run_id: string;
  idempotency_key: string;
  mode: HalMode;
  intent: HalIntent;
  resolution: {
    candidates: unknown[];
    selected: unknown | null;
  };
  actions: HalAction[];
  verification: unknown[];
  logging: {
    summary: string;
    tags: string[];
  };
}
