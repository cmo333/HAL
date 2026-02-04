import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import { HubSpotClient } from "../hubspot/client";
import { runSchemaDiscovery, buildObjectInventory } from "./schemaDiscovery";
import { runPropertyDiscovery } from "./propertyDiscovery";
import { runPipelineDiscovery } from "./pipelineDiscovery";
import { runAssociationDiscovery } from "./associationDiscovery";
import { runSamplingDiscovery } from "./samplingDiscovery";
import { assembleDiscoveryArtifacts } from "./discoveryAssembler";
import { createLogger, getLogLevelFromEnv } from "../utils/logger";

interface DiscoveryConfig {
  stationCodeObjectNameHints: string[];
  ticketPipelineLabelHint: string | null;
  stageLabelMap: Record<string, string[]>;
  sampleDays: number;
  sampleTicketLimit: number;
  sampleStationCodeLimit: number;
  requiredFieldsByIntent: Record<string, string[]>;
  dedupeKeys: string[];
  followupScheduleDays: number[];
}

export async function runDiscovery() {
  dotenv.config();
  const logger = createLogger(getLogLevelFromEnv(process.env.HAL_LOG_LEVEL));

  const token = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
  if (!token) {
    throw new Error("HUBSPOT_PRIVATE_APP_TOKEN is required to run discovery.");
  }

  const config = await loadDiscoveryConfig();
  const sampleDays = Number(process.env.HAL_TIME_WINDOW_DAYS || config.sampleDays || 90);
  const allowWrites = String(process.env.HAL_ALLOW_WRITES).toLowerCase() === "true";
  const maxRps = Number(process.env.HUBSPOT_MAX_REQUESTS_PER_SECOND || 8);

  const client = new HubSpotClient({
    token,
    allowWrites,
    maxRequestsPerSecond: maxRps,
    logger
  });

  const schemaResult = await runSchemaDiscovery(client, config.stationCodeObjectNameHints, logger);
  const objectInventory = buildObjectInventory(schemaResult.schemas);

  const stationSchema = schemaResult.stationCodeSchema;
  const stationObjectType = stationSchema?.objectTypeId;
  const stationFallback = stationSchema?.fullyQualifiedName;

  const propertyTargets = [
    { key: "tickets", objectType: "tickets" },
    { key: "contacts", objectType: "contacts" },
    { key: "companies", objectType: "companies" }
  ];

  if (stationObjectType) {
    propertyTargets.push({
      key: "station_codes",
      objectType: stationObjectType,
      fallbackObjectType: stationFallback
    });
  }

  const propertyResult = await runPropertyDiscovery(client, propertyTargets, logger);

  const pipelineResult = await runPipelineDiscovery(
    client,
    config.ticketPipelineLabelHint,
    config.stageLabelMap,
    logger
  );

  const associationResult = await runAssociationDiscovery(client, stationObjectType, logger);

  const samplingResult = await runSamplingDiscovery(
    client,
    stationObjectType,
    associationResult.memberRepLabel?.typeId,
    sampleDays,
    config.sampleTicketLimit,
    config.sampleStationCodeLimit,
    logger
  );

  const runId = buildRunId();
  const artifactsPath = path.join(process.cwd(), "artifacts", "discovery");

  const pipelinePayload = {
    pipelines: pipelineResult.pipelines,
    selected_pipeline: pipelineResult.selectedPipeline
  };

  const associationsPayload = {
    labels: associationResult.labels,
    member_rep_label: associationResult.memberRepLabel,
    sample_verification: samplingResult
  };

  await assembleDiscoveryArtifacts(
    {
      runId,
      stationCodeSchema: stationSchema,
      memberRepLabel: associationResult.memberRepLabel,
      pipelines: pipelineResult.pipelines,
      selectedPipeline: pipelineResult.selectedPipeline,
      stageIds: pipelineResult.stageIds,
      propertyMap: propertyResult.propertyMap as Record<string, { name: string }[]>,
      requiredFieldsByIntent: config.requiredFieldsByIntent,
      dedupeKeys: config.dedupeKeys,
      followupScheduleDays: config.followupScheduleDays,
      associationSampleVerified: samplingResult.memberRepAssociationVerified,
      objectInventory,
      associationsPayload,
      pipelinePayload,
      propertyPayload: propertyResult.propertyMap
    },
    artifactsPath
  );

  logger.info("Discovery complete", { artifactsPath });
}

function buildRunId(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  return `disc_${year}_${month}_${day}`;
}

async function loadDiscoveryConfig(): Promise<DiscoveryConfig> {
  const configPath = path.join(process.cwd(), "src", "config", "discovery.config.json");
  const raw = await fs.readFile(configPath, "utf-8");
  return JSON.parse(raw) as DiscoveryConfig;
}
