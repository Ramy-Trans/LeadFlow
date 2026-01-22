import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { registerAudioRoutes } from "./replit_integrations/audio/routes";
import { api } from "@shared/routes";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { formSubmissionSchema } from "@shared/schema";
import { notifyLead, wasNotified } from "./notifications/adapter";
import { createCheckoutSession, updateBusinessSubscription, canCreateForm, getSubscriptionInfo, PLANS } from "./billing";
import Stripe from "stripe";

const signupSchema = z.object({
  businessName: z.string().min(1),
  ownerName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().min(1),
  industry: z.string().min(1),
  country: z.string().min(1),
  website: z.string().url().optional().or(z.literal("")).optional(),
});

interface AuthTokenPayload {
  id: number;
  email: string;
}

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not set");
  }
  return process.env.JWT_SECRET;
}

function extractToken(req: any): string | undefined {
  const header = req.headers?.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return undefined;
}

async function authenticateRequest(req: any): Promise<{ businessId: number } | null> {
  try {
    const token = extractToken(req);
    if (!token) return null;
    
    const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
    return { businessId: decoded.id };
  } catch {
    return null;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Authentication
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Register Integrations
  registerChatRoutes(app);
  registerImageRoutes(app);
  registerAudioRoutes(app);

  // Auth - Business Sign Up
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const body = signupSchema.safeParse(req.body);
      if (!body.success) {
        return res.status(400).json({ message: "Invalid input" });
      }

      const {
        businessName,
        ownerName,
        email,
        password,
        phone,
        industry,
        country,
        website,
      } = body.data;

      const existing = await storage.getBusinessByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "Email already exists" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const business = await storage.createBusiness({
        businessName,
        ownerName,
        email,
        passwordHash,
        phone,
        industry,
        country,
        website: website || null,
      });

      const token = jwt.sign(
        { id: business.id, email: business.email } satisfies AuthTokenPayload,
        getJwtSecret(),
        { expiresIn: "7d" },
      );

      return res.json({
        success: true,
        token,
        business: {
          id: business.id,
          businessName: business.businessName,
          email: business.email,
        },
      });
    } catch (err: any) {
      console.error("Signup error", err);
      const message =
        err?.message === "JWT_SECRET is not set"
          ? "Server misconfiguration: missing JWT_SECRET"
          : "Internal Server Error";
      return res.status(500).json({ message });
    }
  });

  // Auth - Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const business = await storage.getBusinessByEmail(email);
      if (!business) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const isValidPassword = await bcrypt.compare(password, business.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign(
        { id: business.id, email: business.email } satisfies AuthTokenPayload,
        getJwtSecret(),
        { expiresIn: "7d" },
      );

      return res.json({
        success: true,
        token,
        business: {
          id: business.id,
          businessName: business.businessName,
          email: business.email,
        },
      });
    } catch (err: any) {
      console.error("Login error", err);
      const message =
        err?.message === "JWT_SECRET is not set"
          ? "Server misconfiguration: missing JWT_SECRET"
          : "Internal Server Error";
      return res.status(500).json({ message });
    }
  });

  app.get("/api/auth/user", async (req, res) => {
    try {
      const token = extractToken(req);
      if (!token) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
      const business = await storage.getBusinessById(decoded.id);
      if (!business) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      return res.json({
        id: business.id,
        businessName: business.businessName,
        email: business.email,
      });
    } catch (err: any) {
      const isAuthError =
        err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError";
      return res
        .status(isAuthError ? 401 : 500)
        .json({ message: isAuthError ? "Unauthorized" : "Internal Server Error" });
    }
  });

  // === PUBLIC FORM SUBMISSION API ===
  // This endpoint does NOT require authentication
  app.post("/api/forms/submit/:formId", async (req, res) => {
    try {
      const { formId } = req.params;
      const redirectUrl = req.query.redirect as string | undefined;
      const validationResult = formSubmissionSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Invalid input",
          errors: validationResult.error.errors 
        });
      }

      const submission = validationResult.data;

      // Find the form and its associated business
      const form = await storage.getFormById(formId);
      if (!form || !form.active) {
        return res.status(404).json({ message: "Form not found or inactive" });
      }

      const business = await storage.getBusinessById(form.businessId);
      if (!business) {
        return res.status(404).json({ message: "Business not found" });
      }

      // Create the lead
      const lead = await storage.createLead({
        businessId: business.id,
        formId: formId,
        name: submission.name,
        email: submission.email || null,
        phone: submission.phone || null,
        message: submission.message || null,
        source: submission.source,
        status: "new",
        notified: false,
      });

      // Send notifications (email only for now, async)
      notifyLead(business, lead, ["email"])
        .then(async (results) => {
          const notified = wasNotified(results);
          if (notified) {
            // Update lead to mark as notified
            await storage.updateLead(lead.id, { notified: true });
          }
        })
        .catch((err: any) => {
          console.error("Notification error:", err);
        });

      // Handle redirect if provided
      if (redirectUrl) {
        return res.redirect(302, redirectUrl);
      }

      return res.status(201).json({ 
        success: true,
        message: "Thank you! Your submission has been received successfully.",
        leadId: lead.id
      });
    } catch (err: any) {
      console.error("Form submission error:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  });

  // === APP ROUTES ===

  // Forms Management
  app.get("/api/forms", async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const forms = await storage.getForms(auth.businessId);
    res.json(forms);
  });

  app.post("/api/forms", async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      // Feature gate: Check if business can create more forms
      const canCreate = await canCreateForm(auth.businessId);
      if (!canCreate) {
        const business = await storage.getBusinessById(auth.businessId);
        return res.status(403).json({ 
          message: `Form limit reached for ${business?.plan || 'Starter'} plan. Upgrade to create more forms.`,
          code: "FORM_LIMIT_REACHED"
        });
      }

      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ message: "Form name is required" });
      }

      // Generate a unique form ID
      const formId = `form-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const form = await storage.createForm({
        id: formId,
        businessId: auth.businessId,
        name,
        active: true,
      });

      res.status(201).json(form);
    } catch (err: any) {
      console.error("Create form error:", err);
      return res.status(500).json({ message: "Failed to create form" });
    }
  });

  app.delete("/api/forms/:formId", async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { formId } = req.params;
    const form = await storage.getFormById(formId);
    
    if (!form || form.businessId !== auth.businessId) {
      return res.status(404).json({ message: "Form not found" });
    }

    await storage.deleteForm(formId);
    res.status(204).send();
  });

  // === BILLING ROUTES ===
  
  // Get subscription info
  app.get("/api/billing/subscription", async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const subscriptionInfo = await getSubscriptionInfo(auth.businessId);
      res.json(subscriptionInfo);
    } catch (err: any) {
      console.error("Get subscription error:", err);
      return res.status(500).json({ message: "Failed to get subscription info" });
    }
  });

  // Create checkout session
  app.post("/api/billing/checkout", async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const { planId } = req.body;
      if (!planId || !PLANS[planId]) {
        return res.status(400).json({ message: "Invalid plan ID" });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const session = await createCheckoutSession(
        auth.businessId,
        planId,
        `${baseUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
        `${baseUrl}/billing/cancel`
      );

      res.json({ sessionId: session.sessionId, url: session.url });
    } catch (err: any) {
      console.error("Create checkout session error:", err);
      return res.status(500).json({ message: err.message || "Failed to create checkout session" });
    }
  });

  // Stripe webhooks
  app.post("/api/billing/webhook", async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !webhookSecret) {
      return res.status(400).json({ message: "Missing signature or webhook secret" });
    }

    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
        apiVersion: "2025-12-15.clover",
      });

      const event = stripe.webhooks.constructEvent(req.rawBody as Buffer, sig as string, webhookSecret);

      console.log(`📬 Webhook received: ${event.type}`);

      // Handle the event
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          const businessId = parseInt(session.metadata?.businessId || "0");
          const planId = session.metadata?.planId;

          if (businessId && planId && session.subscription) {
            await updateBusinessSubscription(
              businessId,
              "active",
              planId as "starter" | "pro" | "agency",
              session.subscription as string
            );
            console.log(`✅ Subscription activated for business ${businessId}`);
          }
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          const businessId = parseInt(subscription.metadata?.businessId || "0");
          
          if (businessId) {
            // Get plan from subscription
            const priceId = subscription.items.data[0]?.price.id;
            let planId: "starter" | "pro" | "agency" = "starter";
            
            // Match price ID to plan
            for (const [key, plan] of Object.entries(PLANS)) {
              if (plan.priceId === priceId) {
                planId = key as "starter" | "pro" | "agency";
                break;
              }
            }

            await updateBusinessSubscription(
              businessId,
              subscription.status as "active" | "cancelled" | "past_due",
              planId,
              subscription.id
            );
            console.log(`✅ Subscription updated for business ${businessId}: ${subscription.status}`);
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          const businessId = parseInt(subscription.metadata?.businessId || "0");
          
          if (businessId) {
            // Downgrade to starter plan
            await updateBusinessSubscription(
              businessId,
              "cancelled",
              "starter"
            );
            console.log(`✅ Subscription cancelled for business ${businessId}, downgraded to starter`);
          }
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (err: any) {
      console.error("Webhook error:", err);
      return res.status(400).json({ message: err.message });
    }
  });

  // Leads
  app.get(api.leads.list.path, async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;
    const leads = await storage.getLeads(auth.businessId, status, search);
    res.json(leads);
  });

  app.get(api.leads.get.path, async (req, res) => {
    const lead = await storage.getLead(Number(req.params.id));
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json(lead);
  });

  app.post(api.leads.create.path, async (req, res) => {
    try {
      const input = api.leads.create.input.parse(req.body);
      const lead = await storage.createLead(input);
      res.status(201).json(lead);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.leads.update.path, async (req, res) => {
    try {
      const input = api.leads.update.input.parse(req.body);
      const lead = await storage.updateLead(Number(req.params.id), input);
      res.json(lead);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.leads.delete.path, async (req, res) => {
    await storage.deleteLead(Number(req.params.id));
    res.status(204).send();
  });

  // Appointments
  app.get(api.appointments.list.path, async (req, res) => {
    const appointments = await storage.getAppointments();
    res.json(appointments);
  });

  app.post(api.appointments.create.path, async (req, res) => {
    try {
      const input = api.appointments.create.input.parse({
        ...req.body,
        date: new Date(req.body.date) // Ensure date is parsed
      });
      const appointment = await storage.createAppointment(input);
      res.status(201).json(appointment);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.appointments.update.path, async (req, res) => {
    try {
      const input = api.appointments.update.input.parse({
        ...req.body,
        date: req.body.date ? new Date(req.body.date) : undefined
      });
      const appointment = await storage.updateAppointment(Number(req.params.id), input);
      res.json(appointment);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.appointments.delete.path, async (req, res) => {
    await storage.deleteAppointment(Number(req.params.id));
    res.status(204).send();
  });

  // Templates
  app.get(api.templates.list.path, async (req, res) => {
    const templates = await storage.getTemplates();
    res.json(templates);
  });

  app.post(api.templates.create.path, async (req, res) => {
    try {
      const input = api.templates.create.input.parse(req.body);
      const template = await storage.createTemplate(input);
      res.status(201).json(template);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.templates.delete.path, async (req, res) => {
    await storage.deleteTemplate(Number(req.params.id));
    res.status(204).send();
  });

  // Dashboard
  app.get(api.dashboard.stats.path, async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const stats = await storage.getDashboardStats(auth.businessId);
    res.json(stats);
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingLeads = await storage.getLeads();
  if (existingLeads.length === 0) {
    console.log("Seeding database...");
    
    // Create a demo business
    const demoBusinessExists = await storage.getBusinessByEmail("demo@leadflowpro.com");
    let demoBusiness;
    
    if (!demoBusinessExists) {
      const hashedPassword = await bcrypt.hash("demo123", 10);
      demoBusiness = await storage.createBusiness({
        businessName: "Demo Real Estate",
        ownerName: "Demo User",
        email: "demo@leadflowpro.com",
        passwordHash: hashedPassword,
        phone: "+971501234567",
        industry: "Real Estate",
        country: "UAE",
        website: "https://demo.leadflowpro.com",
      });
      console.log("✅ Created demo business account (email: demo@leadflowpro.com, password: demo123)");
    } else {
      demoBusiness = demoBusinessExists;
    }

    // Create a demo form
    const demoForm = await storage.createForm({
      id: "demo-contact-form",
      businessId: demoBusiness.id,
      name: "Contact Form",
      active: true,
    });
    console.log(`✅ Created demo form with ID: ${demoForm.id}`);

    // Create sample leads
    const lead1 = await storage.createLead({
      businessId: demoBusiness.id,
      formId: demoForm.id,
      name: "Ahmed Hassan",
      email: "ahmed@example.com",
      phone: "+971501234567",
      source: "website",
      status: "new",
      message: "Interested in premium property",
    });

    const lead2 = await storage.createLead({
      businessId: demoBusiness.id,
      formId: demoForm.id,
      name: "Sarah Jones",
      email: "sarah@example.com",
      phone: "+971559876543",
      source: "instagram",
      status: "contacted",
      message: "Looking for consultation",
    });

    const lead3 = await storage.createLead({
      businessId: demoBusiness.id,
      formId: demoForm.id,
      name: "Mohammed Ali",
      email: "mohammed@example.com",
      phone: "+971523344556",
      source: "whatsapp",
      status: "new",
      message: "Scheduled for viewing",
    });

    await storage.createAppointment({
      leadId: lead3.id,
      title: "Property Viewing",
      date: new Date(Date.now() + 86400000), // Tomorrow
      notes: "Show the downtown apartment"
    });

    await storage.createTemplate({
      name: "Welcome Email",
      content: "Hi {name}, thanks for your interest! How can we help you?",
      type: "email"
    });

    console.log("Seeding complete!");
    console.log("\n📝 Test the public form submission endpoint:");
    console.log(`   POST http://localhost:5000/api/forms/submit/${demoForm.id}`);
    console.log("   Body: { \"name\": \"Test Lead\", \"email\": \"test@example.com\", \"phone\": \"+123456789\", \"message\": \"Test message\", \"source\": \"website\" }\n");
  }
}
