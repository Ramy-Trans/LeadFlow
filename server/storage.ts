import {
  leads, appointments, templates, users,
  type Lead, type InsertLead, type UpdateLeadRequest,
  type Appointment, type InsertAppointment, type UpdateAppointmentRequest,
  type Template, type InsertTemplate, type DashboardStats
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and } from "drizzle-orm";

export interface IStorage {
  // Leads
  getLeads(status?: string, search?: string): Promise<Lead[]>;
  getLead(id: number): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: UpdateLeadRequest): Promise<Lead>;
  deleteLead(id: number): Promise<void>;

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
  getDashboardStats(): Promise<DashboardStats>;
}

export class DatabaseStorage implements IStorage {
  // Leads
  async getLeads(status?: string, search?: string): Promise<Lead[]> {
    let query = db.select().from(leads);
    
    const conditions = [];
    if (status) conditions.push(eq(leads.status, status));
    if (search) conditions.push(sql`(${leads.name} ILIKE ${`%${search}%`} OR ${leads.email} ILIKE ${`%${search}%`} OR ${leads.phone} ILIKE ${`%${search}%`})`);

    if (conditions.length > 0) {
      // @ts-ignore - Drizzle types can be tricky with dynamic where
      query = query.where(and(...conditions));
    }

    return await query.orderBy(desc(leads.createdAt));
  }

  async getLead(id: number): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead;
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    const [lead] = await db.insert(leads).values(insertLead).returning();
    return lead;
  }

  async updateLead(id: number, updateLead: UpdateLeadRequest): Promise<Lead> {
    const [lead] = await db
      .update(leads)
      .set({ ...updateLead, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return lead;
  }

  async deleteLead(id: number): Promise<void> {
    await db.delete(leads).where(eq(leads.id, id));
  }

  // Appointments
  async getAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments).orderBy(desc(appointments.date));
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const [appointment] = await db.insert(appointments).values(insertAppointment).returning();
    return appointment;
  }

  async updateAppointment(id: number, updateAppointment: UpdateAppointmentRequest): Promise<Appointment> {
    const [appointment] = await db
      .update(appointments)
      .set(updateAppointment)
      .where(eq(appointments.id, id))
      .returning();
    return appointment;
  }

  async deleteAppointment(id: number): Promise<void> {
    await db.delete(appointments).where(eq(appointments.id, id));
  }

  // Templates
  async getTemplates(): Promise<Template[]> {
    return await db.select().from(templates).orderBy(desc(templates.createdAt));
  }

  async createTemplate(insertTemplate: InsertTemplate): Promise<Template> {
    const [template] = await db.insert(templates).values(insertTemplate).returning();
    return template;
  }

  async deleteTemplate(id: number): Promise<void> {
    await db.delete(templates).where(eq(templates.id, id));
  }

  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    const allLeads = await db.select().from(leads);
    
    const leadsBySource: Record<string, number> = {};
    const leadsByStatus: Record<string, number> = {};
    
    allLeads.forEach(lead => {
      leadsBySource[lead.source] = (leadsBySource[lead.source] || 0) + 1;
      leadsByStatus[lead.status] = (leadsByStatus[lead.status] || 0) + 1;
    });

    const totalLeads = allLeads.length;
    const closedLeads = leadsByStatus['Closed'] || 0;
    const conversionRate = totalLeads > 0 ? (closedLeads / totalLeads) * 100 : 0;

    const recentLeads = await db.select().from(leads).orderBy(desc(leads.createdAt)).limit(5);

    return {
      totalLeads,
      leadsBySource,
      leadsByStatus,
      conversionRate,
      recentLeads
    };
  }
}

export const storage = new DatabaseStorage();
