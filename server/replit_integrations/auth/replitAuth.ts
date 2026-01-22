import type { Express, RequestHandler } from "express";
import session from "express-session";

export function getSession() {
  return session({
    secret: "dev-secret",
    resave: false,
    saveUninitialized: false,
  });
}

export async function setupAuth(app: Express) {
  console.warn(
    "⚠️ REPLIT OAuth disabled — auth routes will return stub responses"
  );

  // Stub routes
  app.get("/api/login", (_, res) =>
    res.json({ message: "Login disabled in local dev" })
  );
  app.get("/api/callback", (_, res) =>
    res.json({ message: "Callback disabled in local dev" })
  );
  app.get("/api/logout", (_, res) =>
    res.json({ message: "Logout disabled in local dev" })
  );
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  // Allow everything in local dev
  next();
};
