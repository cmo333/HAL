import type { HubSpotProperty } from "../types/hubspot";
import { HubSpotClient } from "./client";

export async function listProperties(client: HubSpotClient, objectType: string): Promise<HubSpotProperty[]> {
  const response = await client.get<{ results?: HubSpotProperty[] }>(`/crm/v3/properties/${objectType}`);
  if (Array.isArray(response as unknown as HubSpotProperty[])) {
    return response as unknown as HubSpotProperty[];
  }
  return response.results ?? [];
}
