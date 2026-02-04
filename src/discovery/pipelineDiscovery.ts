import type { HubSpotPipeline, HubSpotPipelineStage } from "../types/hubspot";
import { listPipelines } from "../hubspot/pipelines";
import type { Logger } from "../utils/logger";

export interface PipelineDiscoveryResult {
  pipelines: HubSpotPipeline[];
  selectedPipeline?: HubSpotPipeline;
  stageIds: Record<string, string>;
}

export async function runPipelineDiscovery(
  client: Parameters<typeof listPipelines>[0],
  labelHint: string | null,
  stageLabelMap: Record<string, string[]>,
  logger?: Logger
): Promise<PipelineDiscoveryResult> {
  logger?.info("Discovering ticket pipelines");
  const pipelines = await listPipelines(client, "tickets");
  const selectedPipeline = selectPipeline(pipelines, labelHint);
  if (!selectedPipeline) {
    logger?.warn("No ticket pipeline selected");
    return { pipelines, stageIds: {} };
  }

  const stageIds: Record<string, string> = {};
  for (const [key, labels] of Object.entries(stageLabelMap)) {
    const stage = findStageByLabel(selectedPipeline.stages, labels);
    if (stage) {
      stageIds[key] = stage.id;
    }
  }

  return { pipelines, selectedPipeline, stageIds };
}

function selectPipeline(pipelines: HubSpotPipeline[], labelHint: string | null): HubSpotPipeline | undefined {
  if (labelHint) {
    const normalized = labelHint.toLowerCase();
    const matched = pipelines.find((pipeline) => pipeline.label.toLowerCase().includes(normalized));
    if (matched) return matched;
  }

  return pipelines
    .filter((pipeline) => !pipeline.archived)
    .sort((a, b) => (a.label || "").localeCompare(b.label || ""))[0];
}

function findStageByLabel(stages: HubSpotPipelineStage[], labels: string[]): HubSpotPipelineStage | undefined {
  const normalized = labels.map((label) => label.toLowerCase());
  return stages.find((stage) => normalized.includes(stage.label.toLowerCase()));
}
