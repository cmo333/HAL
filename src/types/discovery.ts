export interface DiscoveryOutput {
  discovery_run_id: string;
  station_code_object_type: string;
  member_rep_label_id: number;
  ticket_pipeline_id: string;
  stage_ids: {
    waiting_on_member: string;
    in_progress: string;
    completed: string;
    blocked: string;
  };
  required_fields_by_intent: {
    member_rep_change: string[];
  };
  dedupe_keys: string[];
  followup_schedule_days: number[];
  production_ready: boolean;
}

export interface DiscoveryArtifacts {
  objectInventory: unknown;
  propertyMap: unknown;
  pipelines: unknown;
  associations: unknown;
  workflowRules: unknown;
  summary: string;
}

export interface DiscoveryGaps {
  gaps: string[];
}
