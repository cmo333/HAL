import type { HubSpotSchema } from "../types/hubspot";
import { HubSpotClient } from "./client";

export async function listSchemas(client: HubSpotClient): Promise<HubSpotSchema[]> {
  const response = await client.get<{ results?: HubSpotSchema[] }>("/crm-object-schemas/v3/schemas");
  if (Array.isArray((response as unknown as HubSpotSchema[]))) {
    return response as unknown as HubSpotSchema[];
  }
  return response.results ?? [];
}

export function findStationCodeSchema(
  schemas: HubSpotSchema[],
  nameHints: string[]
): HubSpotSchema | undefined {
  const normalizedHints = nameHints.map((hint) => hint.toLowerCase());
  return schemas.find((schema) => {
    const candidates = [schema.name, schema.labels?.singular, schema.labels?.plural, schema.fullyQualifiedName]
      .filter(Boolean)
      .map((value) => String(value).toLowerCase());
    return candidates.some((candidate) => normalizedHints.some((hint) => candidate.includes(hint)));
  });
}
