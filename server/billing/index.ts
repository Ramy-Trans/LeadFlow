import Stripe from "stripe";
import { storage } from "../storage";
import type { Business } from "@shared/schema";

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-12-15.clover",
});

export interface PlanConfig {
  id: "starter" | "pro" | "agency";
  name: string;
  priceId: string;
  maxForms: number;
  features: string[];
}

export const PLANS: Record<string, PlanConfig> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceId: process.env.STRIPE_STARTER_PRICE_ID || "price_starter_monthly",
    maxForms: 1,
    features: [
      "1 form",
      "Up to 100 leads/month",
      "Email notifications",
      "Basic analytics"
    ]
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceId: process.env.STRIPE_PRO_PRICE_ID || "price_pro_monthly",
    maxForms: Infinity, // Unlimited
    features: [
      "Unlimited forms",
      "Unlimited leads",
      "Email notifications",
      "Advanced analytics",
      "Priority support"
    ]
  },
  agency: {
    id: "agency",
    name: "Agency",
    priceId: process.env.STRIPE_AGENCY_PRICE_ID || "price_agency_monthly",
    maxForms: Infinity, // Unlimited
    features: [
      "Unlimited forms",
      "Unlimited leads",
      "Email & WhatsApp notifications",
      "Advanced analytics",
      "Team collaboration",
      "White-label dashboard"
    ]
  }
};

export interface SubscriptionStatus {
  plan: "starter" | "pro" | "agency";
  status: "inactive" | "active" | "cancelled" | "past_due";
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

/**
 * Create a Stripe checkout session for a business
 */
export async function createCheckoutSession(
  businessId: number,
  planId: "starter" | "pro" | "agency",
  successUrl: string,
  cancelUrl: string
): Promise<{ sessionId: string; url: string | null }> {
  const business = await storage.getBusinessById(businessId);
  if (!business) {
    throw new Error("Business not found");
  }

  const plan = PLANS[planId];
  if (!plan) {
    throw new Error(`Plan ${planId} not found`);
  }

  // Create or retrieve Stripe customer
  let stripeCustomerId = business.stripeCustomerId;
  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: business.email,
      name: business.businessName,
      metadata: {
        businessId: business.id.toString()
      }
    });
    stripeCustomerId = customer.id;
    
    // Update business with customer ID
    await storage.updateBusiness(business.id, {
      stripeCustomerId
    });
  }

  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{
      price: plan.priceId,
      quantity: 1
    }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      businessId: business.id.toString(),
      planId: plan.id
    }
  });

  return {
    sessionId: session.id,
    url: session.url
  };
}

/**
 * Update business subscription based on Stripe webhook event
 */
export async function updateBusinessSubscription(
  businessId: number,
  subscriptionStatus: "active" | "cancelled" | "past_due" | "unpaid",
  plan: "starter" | "pro" | "agency",
  stripeSubscriptionId?: string
): Promise<void> {
  const business = await storage.getBusinessById(businessId);
  if (!business) {
    throw new Error("Business not found");
  }

  // Map Stripe status to our status
  let mappedStatus: "active" | "cancelled" | "past_due" | "inactive";
  switch (subscriptionStatus) {
    case "active":
      mappedStatus = "active";
      break;
    case "cancelled":
      mappedStatus = "cancelled";
      break;
    case "past_due":
    case "unpaid":
      mappedStatus = "past_due";
      break;
    default:
      mappedStatus = "inactive";
  }

  await storage.updateBusiness(businessId, {
    plan,
    subscriptionStatus: mappedStatus,
    stripeSubscriptionId
  });
}

/**
 * Cancel subscription for a business
 */
export async function cancelSubscription(businessId: number): Promise<void> {
  const business = await storage.getBusinessById(businessId);
  if (!business || !business.stripeSubscriptionId) {
    throw new Error("No active subscription found");
  }

  // Cancel the subscription in Stripe
  await stripe.subscriptions.del(business.stripeSubscriptionId, {
    invoice_now: true,
    prorate: true
  });

  // Update local record
  await storage.updateBusiness(businessId, {
    subscriptionStatus: "cancelled"
  });
}

/**
 * Check if a business can create a new form based on their plan
 */
export async function canCreateForm(businessId: number): Promise<boolean> {
  const business = await storage.getBusinessById(businessId);
  if (!business) {
    return false;
  }

  const plan = PLANS[business.plan];
  if (!plan) {
    // Default to starter plan if plan is invalid
    return false;
  }

  if (plan.maxForms === Infinity) {
    // Unlimited forms for Pro/Agency plans
    return true;
  }

  // Count existing forms for this business
  const forms = await storage.getForms(businessId);
  return forms.length < plan.maxForms;
}

/**
 * Get current business subscription info
 */
export async function getSubscriptionInfo(businessId: number): Promise<SubscriptionStatus> {
  const business = await storage.getBusinessById(businessId);
  if (!business) {
    throw new Error("Business not found");
  }

  return {
    plan: business.plan,
    status: business.subscriptionStatus,
    stripeCustomerId: business.stripeCustomerId || undefined,
    stripeSubscriptionId: business.stripeSubscriptionId || undefined
  };
}

/**
 * Get plan configuration by ID
 */
export function getPlan(planId: string): PlanConfig | undefined {
  return PLANS[planId];
}
