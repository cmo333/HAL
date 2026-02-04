import type { HubSpotSchema } from "../types/hubspot";
import { listSchemas, findStationCodeSchema } from "../hubspot/schemas";
import type { Logger } from "../utils/logger";

export interface SchemaDiscoveryResult {
  schemas: HubSpotSchema[];
  stationCodeSchema?: HubSpotSchema;
}

export async function runSchemaDiscovery(
  client: Parameters<typeof listSchemas>[0],
  nameHints: string[],
  logger?: Logger
): Promise<SchemaDiscoveryResult> {
  logger?.info("Discovering object schemas");
  const schemas = await listSchemas(client);
  const stationCodeSchema = findStationCodeSchema(schemas, nameHints);
  if (!stationCodeSchema) {
    logger?.warn("Station Code schema not found", { nameHints });
  }
  return { schemas, stationCodeSchema };
}

export function buildObjectInventory(schemas: HubSpotSchema[]) {
  return schemas.map((schema) => ({
    name: schema.name,
    objectTypeId: schema.objectTypeId,
    labels: schema.labels,
    fullyQualifiedName: schema.fullyQualifiedName,
    archived: schema.archived ?? false
  }));
}
