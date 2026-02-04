import type { HubSpotProperty } from "../types/hubspot";
import { listProperties } from "../hubspot/properties";
import { HubSpotError } from "../hubspot/client";
import type { Logger } from "../utils/logger";

export interface PropertyTarget {
  key: string;
  objectType: string;
  fallbackObjectType?: string;
}

export interface PropertyDiscoveryResult {
  propertyMap: Record<string, HubSpotProperty[]>;
}

export async function runPropertyDiscovery(
  client: Parameters<typeof listProperties>[0],
  targets: PropertyTarget[],
  logger?: Logger
): Promise<PropertyDiscoveryResult> {
  const propertyMap: Record<string, HubSpotProperty[]> = {};

  for (const target of targets) {
    try {
      logger?.info("Discovering properties", { objectType: target.objectType });
      propertyMap[target.key] = await listProperties(client, target.objectType);
      continue;
    } catch (error) {
      if (error instanceof HubSpotError && error.code === "NOT_FOUND" && target.fallbackObjectType) {
        logger?.warn("Primary object type not found, trying fallback", {
          objectType: target.objectType,
          fallback: target.fallbackObjectType
        });
        propertyMap[target.key] = await listProperties(client, target.fallbackObjectType);
        continue;
      }
      throw error;
    }
  }

  return { propertyMap };
}
