import type { Lead, Business } from "@shared/schema";
import { sendNewLeadNotification } from "../notifier";

/**
 * Send email notification for new lead
 * @returns true if sent successfully, false otherwise
 */
export async function sendEmailNotification(lead: Lead, business: Business): Promise<boolean> {
  return await sendNewLeadNotification(lead, business);
}
