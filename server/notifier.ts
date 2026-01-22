import nodemailer from "nodemailer";
import type { Lead, Business } from "@shared/schema";

export interface EmailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  fromEmail: string;
}

function getEmailConfig(): EmailConfig | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_FROM_EMAIL } = process.env;
  
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !NOTIFY_FROM_EMAIL) {
    return null;
  }
  
  return {
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    user: SMTP_USER,
    pass: SMTP_PASS,
    fromEmail: NOTIFY_FROM_EMAIL,
  };
}

/**
 * Send email notification for new lead
 * @returns true if sent successfully, false otherwise
 */
export async function sendNewLeadNotification(lead: Lead, business: Business): Promise<boolean> {
  const config = getEmailConfig();
  
  if (!config) {
    console.warn("⚠️ Email notification disabled: SMTP credentials not configured");
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    const submissionTime = lead.createdAt 
      ? new Date(lead.createdAt).toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "Unknown";

    const emailBody = `
<h2>New Lead Submission</h2>
<p>You have received a new lead for <strong>${business.businessName}</strong>.</p>

<h3>Lead Details:</h3>
<ul>
  <li><strong>Name:</strong> ${lead.name}</li>
  <li><strong>Email:</strong> ${lead.email || "Not provided"}</li>
  <li><strong>Phone:</strong> ${lead.phone || "Not provided"}</li>
  <li><strong>Source:</strong> ${lead.source}</li>
  <li><strong>Message:</strong> ${lead.message || "No message"}</li>
  <li><strong>Submitted:</strong> ${submissionTime}</li>
</ul>

<p>Log in to your dashboard to manage this lead.</p>
`;

    await transporter.sendMail({
      from: config.fromEmail,
      to: business.email,
      subject: `New Lead: ${lead.name}`,
      html: emailBody,
    });

    console.log(`✅ Email notification sent to ${business.email}`);
    return true;
  } catch (error) {
    console.error("❌ Failed to send email notification:", error);
    return false;
  }
}
