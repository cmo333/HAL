import { HubSpotClient } from "./client";

export async function createOrUpdateTicket(): Promise<void> {
  throw new Error("HAL Runner not implemented yet.");
}

export async function getTicketById(client: HubSpotClient, ticketId: string) {
  return client.get(`/crm/v3/objects/tickets/${ticketId}`, { readOnly: true });
}
