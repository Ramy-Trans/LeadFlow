import type { Express } from "express";

// Local-dev stub auth routes so the server can start without Replit OAuth.
// These endpoints keep the shape expected by the client but always report
// unauthenticated when running locally.
export function registerAuthRoutes(app: Express) {
  app.get("/api/me", (_req, res) => {
    res.json({
      authenticated: false,
      user: null,
      message: "Auth disabled in local dev",
    });
  });

  app.get("/api/login", (_req, res) => {
    res.json({ message: "Login disabled in local dev" });
  });

  app.get("/api/logout", (_req, res) => {
    res.json({ message: "Logout disabled in local dev" });
  });

  app.get("/api/callback", (_req, res) => {
    res.json({ message: "Callback disabled in local dev" });
  });
}
