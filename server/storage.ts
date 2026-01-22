import {
  type Lead,
  type InsertLead,
  type UpdateLeadRequest,
  type Appointment,
  type InsertAppointment,
  type UpdateAppointmentRequest,
  type Template,
  type InsertTemplate,
  type DashboardStats,
  type Business,
  type InsertBusiness,
  type Form,
  type InsertForm,
} from "@shared/schema";

export interface IStorage {
  // Leads
  getLeads(businessId?: number, status?: string, search?: string): Promise<Lead[]>;
  getLead(id: number): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: UpdateLeadRequest): Promise<Lead>;
  deleteLead(id: number): Promise<void>;

  // Forms
  getForms(businessId: number): Promise<Form[]>;
  getFormById(formId: string): Promise<Form | undefined>;
  createForm(form: InsertForm): Promise<Form>;
  deleteForm(formId: string): Promise<void>;

  // Appointments
  getAppointments(): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: number, appointment: UpdateAppointmentRequest): Promise<Appointment>;
  deleteAppointment(id: number): Promise<void>;

  // Templates
  getTemplates(): Promise<Template[]>;
  createTemplate(template: InsertTemplate): Promise<Template>;
  deleteTemplate(id: number): Promise<void>;

  // Dashboard
  getDashboardStats(businessId: number): Promise<DashboardStats>;

  // Auth / Businesses
  createBusiness(business: InsertBusiness): Promise<Business>;
  getBusinessByEmail(email: string): Promise<Business | undefined>;
  getBusinessById(id: number): Promise<Business | undefined>;
  updateBusiness(id: number, updates: Partial<Business>): Promise<Business>;
}

// Lightweight in-memory storage for local development.
// This avoids needing a real database connection when running `npm run dev`.
class InMemoryStorage implements IStorage {
  private leads: Lead[] = [];
  private appointments: Appointment[] = [];
  private templates: Template[] = [];
  private businesses: Business[] = [];
  private forms: Form[] = [];
  private leadId = 1;
  private appointmentId = 1;
  private templateId = 1;
  private businessId = 1;

  // Leads
  async getLeads(businessId?: number, status?: string, search?: string): Promise<Lead[]> {
    let results = [...this.leads];
    if (businessId) results = results.filter((l) => l.businessId === businessId);
    if (status) results = results.filter((l) => l.status === status);
    if (search) {
      const term = search.toLowerCase();
      results = results.filter(
        (l) =>
          l.name.toLowerCase().includes(term) ||
          (l.email ?? "").toLowerCase().includes(term) ||
          (l.phone ?? "").toLowerCase().includes(term),
      );
    }
    // Newest first
    return results.sort(
      (a, b) =>
        (b.createdAt ? new Date(b.createdAt).getTime() : 0) -
        (a.createdAt ? new Date(a.createdAt).getTime() : 0),
    );
  }

  async getLead(id: number): Promise<Lead | undefined> {
    return this.leads.find((l) => l.id === id);
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    const lead: Lead = {
      id: this.leadId++,
      createdAt: new Date(),
      updatedAt: new Date(),
      email: null,
      phone: null,
      message: null,
      formId: null,
      notes: null,
      assignedTo: null,
      status: "new",
      notified: false,
      ...insertLead,
    };
    this.leads.push(lead);
    return lead;
  }

  async updateLead(id: number, updateLead: UpdateLeadRequest): Promise<Lead> {
    const existing = await this.getLead(id);
    if (!existing) {
      throw new Error("Lead not found");
    }
    Object.assign(existing, updateLead, { updatedAt: new Date() });
    return existing;
  }

  async deleteLead(id: number): Promise<void> {
    this.leads = this.leads.filter((l) => l.id !== id);
  }

  // Forms
  async getForms(businessId: number): Promise<Form[]> {
    return this.forms.filter((f) => f.businessId === businessId);
  }

  async getFormById(formId: string): Promise<Form | undefined> {
    return this.forms.find((f) => f.id === formId);
  }

  async createForm(form: InsertForm): Promise<Form> {
    const record: Form = {
      createdAt: new Date(),
      active: true,
      ...form,
    };
    this.forms.push(record);
    return record;
  }

  async deleteForm(formId: string): Promise<void> {
    this.forms = this.forms.filter((f) => f.id !== formId);
  }

  // Appointments
  async getAppointments(): Promise<Appointment[]> {
    return [...this.appointments].sort(
      (a, b) =>
        (b.date ? new Date(b.date).getTime() : 0) -
        (a.date ? new Date(a.date).getTime() : 0),
    );
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const appointment: Appointment = {
      id: this.appointmentId++,
      createdAt: new Date(),
      notes: null,
      ...insertAppointment,
    };
    this.appointments.push(appointment);
    return appointment;
  }

  async updateAppointment(id: number, updateAppointment: UpdateAppointmentRequest): Promise<Appointment> {
    const existing = this.appointments.find((a) => a.id === id);
    if (!existing) {
      throw new Error("Appointment not found");
    }
    Object.assign(existing, updateAppointment);
    return existing;
  }

  async deleteAppointment(id: number): Promise<void> {
    this.appointments = this.appointments.filter((a) => a.id !== id);
  }

  // Templates
  async getTemplates(): Promise<Template[]> {
    return [...this.templates].sort(
      (a, b) =>
        (b.createdAt ? new Date(b.createdAt).getTime() : 0) -
        (a.createdAt ? new Date(a.createdAt).getTime() : 0),
    );
  }

  async createTemplate(insertTemplate: InsertTemplate): Promise<Template> {
    const template: Template = {
      id: this.templateId++,
      createdAt: new Date(),
      ...insertTemplate,
    };
    this.templates.push(template);
    return template;
  }

  async deleteTemplate(id: number): Promise<void> {
    this.templates = this.templates.filter((t) => t.id !== id);
  }

  // Dashboard
  async getDashboardStats(businessId: number): Promise<DashboardStats> {
    const allLeads = await this.getLeads(businessId);

    const leadsBySource: Record<string, number> = {};
    const leadsByStatus: Record<string, number> = {};
    
    allLeads.forEach(lead => {
      leadsBySource[lead.source] = (leadsBySource[lead.source] || 0) + 1;
      leadsByStatus[lead.status] = (leadsByStatus[lead.status] || 0) + 1;
    });

    const totalLeads = allLeads.length;
    const closedLeads = leadsByStatus['closed'] || 0;
    const conversionRate = totalLeads > 0 ? (closedLeads / totalLeads) * 100 : 0;

    const recentLeads = [...allLeads]
      .sort(
        (a, b) =>
          (b.createdAt ? new Date(b.createdAt).getTime() : 0) -
          (a.createdAt ? new Date(a.createdAt).getTime() : 0),
      )
      .slice(0, 5);

    return {
      totalLeads,
      leadsBySource,
      leadsByStatus,
      conversionRate,
      recentLeads
    };
  }

  // Businesses / Auth
  async createBusiness(business: InsertBusiness): Promise<Business> {
    const record: Business = {
      id: this.businessId++,
      createdAt: new Date(),
      website: null,
      plan: "starter",
      subscriptionStatus: "inactive",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      ...business,
    };
    this.businesses.push(record);
    return record;
  }

  async getBusinessByEmail(email: string): Promise<Business | undefined> {
    return this.businesses.find(
      (b) => b.email.toLowerCase() === email.toLowerCase(),
    );
  }

  async getBusinessById(id: number): Promise<Business | undefined> {
    return this.businesses.find((b) => b.id === id);
  }

  async updateBusiness(id: number, updates: Partial<Business>): Promise<Business> {
    const existing = await this.getBusinessById(id);
    if (!existing) {
      throw new Error("Business not found");
    }
    Object.assign(existing, updates);
    return existing;
  }
}

export const storage = new InMemoryStorage();
