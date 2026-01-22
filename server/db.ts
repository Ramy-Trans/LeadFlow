// server/db.ts — fully local dev version

export const db = {
  getLeads: async () => [],
  getUsers: async () => [],
  insertLead: async (lead: any) => lead,
  upsertUser: async (user: any) => user,
  // Add more methods your app uses
};

// Optional: fake pool object for compatibility
export const pool = {
  query: async () => ({ rows: [] }),
};
