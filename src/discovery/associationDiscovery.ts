import { listAssociationLabels } from "../hubspot/associations";
import type { HubSpotAssociationLabel } from "../types/hubspot";
import type { Logger } from "../utils/logger";

export interface AssociationDiscoveryResult {
  labels: HubSpotAssociationLabel[];
  memberRepLabel?: HubSpotAssociationLabel;
}

export async function runAssociationDiscovery(
  client: Parameters<typeof listAssociationLabels>[0],
  stationCodeObjectType: string | undefined,
  logger?: Logger
): Promise<AssociationDiscoveryResult> {
  if (!stationCodeObjectType) {
    return { labels: [] };
  }

  logger?.info("Discovering association labels", { stationCodeObjectType });
  const labelsForward = await listAssociationLabels(client, stationCodeObjectType, "contacts");
  const labelsReverse = await listAssociationLabels(client, "contacts", stationCodeObjectType);
  const labels = [...labelsForward, ...labelsReverse];
  const memberRepLabel = findMemberRepLabel(labels);

  if (!memberRepLabel) {
    logger?.warn("Member Representative association label not found");
  }

  return { labels, memberRepLabel };
}

function findMemberRepLabel(labels: HubSpotAssociationLabel[]): HubSpotAssociationLabel | undefined {
  const needle = "member representative";
  return labels.find((label) => {
    const direct = label.label?.toLowerCase() ?? "";
    const inverse = label.inverseLabel?.toLowerCase() ?? "";
    return direct.includes(needle) || inverse.includes(needle) || direct.includes("member rep") || inverse.includes("member rep");
  });
}
