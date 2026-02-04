import fs from "fs/promises";
import path from "path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import discoverySchema from "../models/discoveryOutput.schema.json";
import type { DiscoveryOutput } from "../types/discovery";
import type { HubSpotSchema, HubSpotAssociationLabel, HubSpotPipeline } from "../types/hubspot";

export interface DiscoveryAssemblerInput {
  runId: string;
  stationCodeSchema?: HubSpotSchema;
  memberRepLabel?: HubSpotAssociationLabel;
  pipelines: HubSpotPipeline[];
  selectedPipeline?: HubSpotPipeline;
  stageIds: Record<string, string>;
  propertyMap: Record<string, { name: string }[]>;
  requiredFieldsByIntent: Record<string, string[]>;
  dedupeKeys: string[];
  followupScheduleDays: number[];
  associationSampleVerified: boolean;
  objectInventory: unknown;
  associationsPayload: unknown;
  pipelinePayload: unknown;
  propertyPayload: unknown;
}

export interface DiscoveryAssemblerResult {
  output: DiscoveryOutput;
  gaps: string[];
}

export async function assembleDiscoveryArtifacts(
  input: DiscoveryAssemblerInput,
  artifactsPath: string
): Promise<DiscoveryAssemblerResult> {
  const gaps: string[] = [];
  if (!input.stationCodeSchema?.objectTypeId) {
    gaps.push("Station Code custom object type was not discovered.");
  }
  if (!input.memberRepLabel?.typeId) {
    gaps.push("Member Representative association label ID was not discovered.");
  }
  if (!input.selectedPipeline?.id) {
    gaps.push("Ticket pipeline ID was not discovered.");
  }

  const requiredStages = ["waiting_on_member", "in_progress", "completed", "blocked"];
  for (const stageKey of requiredStages) {
    if (!input.stageIds[stageKey]) {
      gaps.push(`Ticket pipeline stage missing: ${stageKey}`);
    }
  }

  if (!input.associationSampleVerified) {
    gaps.push("Association traversal could not be verified from samples.");
  }

  const requiredFields = input.requiredFieldsByIntent.member_rep_change ?? [];
  const discoveredPropertyNames = new Set(
    Object.values(input.propertyMap).flat().map((prop) => prop.name)
  );
  for (const field of requiredFields) {
    if (field === "new_rep_email") continue;
    if (!discoveredPropertyNames.has(field)) {
      gaps.push(`Required field not found in properties: ${field}`);
    }
  }

  const output: DiscoveryOutput = {
    discovery_run_id: input.runId,
    station_code_object_type: input.stationCodeSchema?.objectTypeId ?? "",
    member_rep_label_id: input.memberRepLabel?.typeId ?? 0,
    ticket_pipeline_id: input.selectedPipeline?.id ?? "",
    stage_ids: {
      waiting_on_member: input.stageIds.waiting_on_member ?? "",
      in_progress: input.stageIds.in_progress ?? "",
      completed: input.stageIds.completed ?? "",
      blocked: input.stageIds.blocked ?? ""
    },
    required_fields_by_intent: {
      member_rep_change: input.requiredFieldsByIntent.member_rep_change ?? []
    },
    dedupe_keys: input.dedupeKeys,
    followup_schedule_days: input.followupScheduleDays,
    production_ready: gaps.length === 0
  };

  validateDiscoveryOutput(output);

  await fs.mkdir(artifactsPath, { recursive: true });

  await writeJson(path.join(artifactsPath, "hubspot_object_inventory.json"), input.objectInventory);
  await writeJson(path.join(artifactsPath, "property_map.json"), input.propertyPayload);
  await writeJson(path.join(artifactsPath, "pipelines.json"), input.pipelinePayload);
  await writeJson(path.join(artifactsPath, "associations.json"), input.associationsPayload);
  await writeJson(path.join(artifactsPath, "workflow_rules.json"), {
    required_fields_by_intent: input.requiredFieldsByIntent,
    dedupe_keys: input.dedupeKeys,
    followup_schedule_days: input.followupScheduleDays
  });
  await writeJson(path.join(artifactsPath, "discovery_output.json"), output);

  const summary = buildSummary(output, gaps, {
    stationCodeSchema: input.stationCodeSchema,
    memberRepLabel: input.memberRepLabel,
    selectedPipeline: input.selectedPipeline
  });

  await fs.writeFile(path.join(artifactsPath, "discovery_summary.md"), summary, "utf-8");

  return { output, gaps };
}

export function validateDiscoveryOutput(output: DiscoveryOutput) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(discoverySchema);
  const valid = validate(output);
  if (!valid) {
    const errors = ajv.errorsText(validate.errors);
    throw new Error(`Discovery output failed schema validation: ${errors}`);
  }
}

function buildSummary(
  output: DiscoveryOutput,
  gaps: string[],
  context: {
    stationCodeSchema?: HubSpotSchema;
    memberRepLabel?: HubSpotAssociationLabel;
    selectedPipeline?: HubSpotPipeline;
  }
): string {
  const lines: string[] = [];
  lines.push(`# Discovery Summary (${new Date().toISOString()})`);
  lines.push("");
  lines.push(`- Run ID: ${output.discovery_run_id}`);
  lines.push(`- Station Code Object Type: ${output.station_code_object_type || "NOT FOUND"}`);
  lines.push(
    `- Member Rep Association Label ID: ${output.member_rep_label_id || "NOT FOUND"}`
  );
  lines.push(`- Ticket Pipeline ID: ${output.ticket_pipeline_id || "NOT FOUND"}`);
  lines.push("- Stage IDs:");
  lines.push(`  - waiting_on_member: ${output.stage_ids.waiting_on_member || "NOT FOUND"}`);
  lines.push(`  - in_progress: ${output.stage_ids.in_progress || "NOT FOUND"}`);
  lines.push(`  - completed: ${output.stage_ids.completed || "NOT FOUND"}`);
  lines.push(`  - blocked: ${output.stage_ids.blocked || "NOT FOUND"}`);
  lines.push("");
  lines.push("- Required fields (member_rep_change):");
  for (const field of output.required_fields_by_intent.member_rep_change) {
    lines.push(`  - ${field}`);
  }
  lines.push("");
  lines.push(`- Production Ready: ${output.production_ready ? "true" : "false"}`);
  if (gaps.length > 0) {
    lines.push("");
    lines.push("## Gaps");
    for (const gap of gaps) {
      lines.push(`- ${gap}`);
    }
  }
  lines.push("");
  if (context.stationCodeSchema) {
    lines.push(`- Station Code Schema Name: ${context.stationCodeSchema.name}`);
  }
  if (context.memberRepLabel) {
    lines.push(`- Member Rep Label: ${context.memberRepLabel.label}`);
  }
  if (context.selectedPipeline) {
    lines.push(`- Ticket Pipeline Label: ${context.selectedPipeline.label}`);
  }
  lines.push("");
  return lines.join("\n");
}

async function writeJson(filePath: string, value: unknown) {
  const json = JSON.stringify(value, null, 2);
  await fs.writeFile(filePath, json, "utf-8");
}
