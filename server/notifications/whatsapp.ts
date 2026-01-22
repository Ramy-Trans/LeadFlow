import type { Lead, Business } from "@shared/schema";

/**
 * WhatsApp notification stub - ready for future implementation
 * 
 * TO IMPLEMENT:
 * 1. Add WHATSAPP_API_KEY to environment variables
 * 2. Add WHATSAPP_PHONE_ID to environment variables
 * 3. Use WhatsApp Business API or Twilio
 * 4. Format message according to WhatsApp best practices
 * 
 * @returns false (not implemented yet)
 */
export async function sendWhatsAppNotification(lead: Lead, business: Business): Promise<boolean> {
  console.log("📱 WhatsApp notification stub called");
  console.log(`   Business: ${business.businessName}`);
  console.log(`   Lead: ${lead.name} (${lead.phone || "no phone"})`);
  console.log("   ⚠️  WhatsApp integration not yet implemented");
  
  // Future implementation:
  // const apiKey = process.env.WHATSAPP_API_KEY;
  // if (!apiKey) return false;
  // 
  // const message = formatWhatsAppMessage(lead, business);
  // const response = await sendWhatsAppMessage(business.phone, message);
  // return response.success;
  
  return false;
}

/**
 * Format WhatsApp message for lead notification (stub)
 */
function formatWhatsAppMessage(lead: Lead, business: Business): string {
  return `
🔔 *New Lead Alert*

*${business.businessName}*

👤 Name: ${lead.name}
📧 Email: ${lead.email || "Not provided"}
📞 Phone: ${lead.phone || "Not provided"}
💬 Message: ${lead.message || "No message"}
🌐 Source: ${lead.source}

View in dashboard to respond!
`.trim();
}
