import type { HubSpotPipeline } from "../types/hubspot";
import { HubSpotClient } from "./client";

export async function listPipelines(client: HubSpotClient, objectType: string): Promise<HubSpotPipeline[]> {
  const response = await client.get<{ results?: HubSpotPipeline[] }>(`/crm/v3/pipelines/${objectType}`);
  if (Array.isArray(response as unknown as HubSpotPipeline[])) {
    return response as unknown as HubSpotPipeline[];
  }
  return response.results ?? [];
}
