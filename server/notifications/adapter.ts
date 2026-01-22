import type { Lead, Business } from "@shared/schema";
import { sendEmailNotification } from "./email";
import { sendWhatsAppNotification } from "./whatsapp";

export type NotificationChannel = "email" | "whatsapp";

export interface NotificationResult {
  success: boolean;
  channel: NotificationChannel;
  error?: string;
}

/**
 * Unified notification adapter that routes notifications to appropriate channels
 */
export async function notifyLead(
  business: Business,
  lead: Lead,
  channels: NotificationChannel[]
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  for (const channel of channels) {
    try {
      let success = false;

      switch (channel) {
        case "email":
          success = await sendEmailNotification(lead, business);
          break;

        case "whatsapp":
          success = await sendWhatsAppNotification(lead, business);
          break;

        default:
          console.warn(`Unknown notification channel: ${channel}`);
      }

      results.push({
        success,
        channel,
      });
    } catch (error: any) {
      console.error(`Failed to send ${channel} notification:`, error);
      results.push({
        success: false,
        channel,
        error: error.message || "Unknown error",
      });
    }
  }

  return results;
}

/**
 * Check if at least one notification was successful
 */
export function wasNotified(results: NotificationResult[]): boolean {
  return results.some((r) => r.success);
}
