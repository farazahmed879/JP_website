import { Router } from "express";
import { isDbReady } from "../db";

export const healthRouter = Router();

/** Used by Docker health checks and uptime monitoring. 503 when the database is unreachable. */
healthRouter.get("/", (_req, res) => {
  const db = isDbReady();
  res.status(db ? 200 : 503).json({
    status: db ? "ok" : "degraded",
    db: db ? "up" : "down",
    uptime: Math.round(process.uptime()),
  });
});
