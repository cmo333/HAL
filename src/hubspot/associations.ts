import type { HubSpotAssociationLabel, HubSpotAssociationResponse } from "../types/hubspot";
import { HubSpotClient } from "./client";

export async function listAssociationLabels(
  client: HubSpotClient,
  fromObjectType: string,
  toObjectType: string
): Promise<HubSpotAssociationLabel[]> {
  const response = await client.get<{ results?: HubSpotAssociationLabel[] }>(
    `/crm/v4/associations/${fromObjectType}/${toObjectType}/labels`
  );
  if (Array.isArray(response as unknown as HubSpotAssociationLabel[])) {
    return response as unknown as HubSpotAssociationLabel[];
  }
  return response.results ?? [];
}

export async function listAssociations(
  client: HubSpotClient,
  fromObjectType: string,
  fromObjectId: string,
  toObjectType: string
): Promise<HubSpotAssociationResponse> {
  return client.get<HubSpotAssociationResponse>(
    `/crm/objects/v4/${fromObjectType}/${fromObjectId}/associations/${toObjectType}`
  );
}
