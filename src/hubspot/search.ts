import type { HubSpotSearchResponse, HubSpotObject } from "../types/hubspot";
import { HubSpotClient } from "./client";

export interface SearchRequest {
  filterGroups: Array<{ filters: Array<{ propertyName: string; operator: string; value: string }> }>;
  sorts?: string[];
  properties?: string[];
  limit?: number;
  after?: string;
}

export async function searchObjects(
  client: HubSpotClient,
  objectType: string,
  request: SearchRequest,
  maxResults: number
): Promise<HubSpotObject[]> {
  const results: HubSpotObject[] = [];
  let after = request.after;

  while (results.length < maxResults) {
    const limit = Math.min(request.limit ?? 100, maxResults - results.length);
    const response = await client.post<HubSpotSearchResponse<HubSpotObject>>(
      `/crm/v3/objects/${objectType}/search`,
      {
        body: {
          filterGroups: request.filterGroups,
          sorts: request.sorts,
          properties: request.properties,
          limit,
          after
        },
        readOnly: true
      }
    );

    results.push(...(response.results ?? []));
    after = response.paging?.next?.after;
    if (!after) break;
  }

  return results;
}
