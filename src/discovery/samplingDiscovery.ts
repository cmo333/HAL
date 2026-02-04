import { searchObjects } from "../hubspot/search";
import { listAssociations } from "../hubspot/associations";
import type { HubSpotObject } from "../types/hubspot";
import type { Logger } from "../utils/logger";

export interface SamplingDiscoveryResult {
  ticketSampleCount: number;
  stationCodeSampleCount: number;
  memberRepAssociationVerified: boolean;
  memberRepAssociationMatches: number;
}

export async function runSamplingDiscovery(
  client: Parameters<typeof searchObjects>[0],
  stationCodeObjectType: string | undefined,
  memberRepLabelId: number | undefined,
  sampleDays: number,
  ticketLimit: number,
  stationCodeLimit: number,
  logger?: Logger
): Promise<SamplingDiscoveryResult> {
  logger?.info("Sampling recent tickets");
  const since = Date.now() - sampleDays * 24 * 60 * 60 * 1000;

  const tickets = await searchObjects(
    client,
    "tickets",
    {
      filterGroups: [
        {
          filters: [
            {
              propertyName: "hs_lastmodifieddate",
              operator: "GTE",
              value: String(since)
            }
          ]
        }
      ],
      properties: ["hs_pipeline", "hs_pipeline_stage"],
      limit: Math.min(ticketLimit, 100)
    },
    ticketLimit
  );

  let stationCodeSample: HubSpotObject[] = [];
  if (stationCodeObjectType) {
    logger?.info("Sampling station code records");
    stationCodeSample = await searchObjects(
      client,
      stationCodeObjectType,
      {
        filterGroups: [
          {
            filters: [
              {
                propertyName: "hs_createdate",
                operator: "GTE",
                value: "0"
              }
            ]
          }
        ],
        properties: ["hs_createdate"],
        limit: Math.min(stationCodeLimit, 100)
      },
      stationCodeLimit
    );
  }

  let matches = 0;
  let verified = false;

  if (stationCodeObjectType && memberRepLabelId && stationCodeSample.length > 0) {
    for (const record of stationCodeSample) {
      const associationResponse = await listAssociations(
        client,
        stationCodeObjectType,
        record.id,
        "contacts"
      );
      for (const assoc of associationResponse.results ?? []) {
        const hasLabel = assoc.associationTypes?.some((type) => type.typeId === memberRepLabelId);
        if (hasLabel) {
          matches += 1;
          verified = true;
        }
      }
      if (verified) break;
    }
  }

  if (!verified) {
    logger?.warn("Member rep association traversal not verified by sample", {
      stationCodeSamples: stationCodeSample.length,
      matches
    });
  }

  return {
    ticketSampleCount: tickets.length,
    stationCodeSampleCount: stationCodeSample.length,
    memberRepAssociationVerified: verified,
    memberRepAssociationMatches: matches
  };
}
