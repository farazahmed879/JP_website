import type { Request } from "express";
import { logger } from "../logger";
import { AuditLog } from "../models/audit";

/** Record an action. Never throws: a failed audit write must not break the request. */
export async function audit(
  req: Request,
  action: string,
  target?: string,
  extra?: { userId?: string; email?: string; meta?: Record<string, unknown> },
) {
  try {
    await AuditLog.create({
      user: extra?.userId ?? req.user?.id ?? null,
      email: extra?.email,
      action,
      target,
      ip: req.ip,
      meta: extra?.meta,
    });
  } catch (err) {
    logger.error({ err, action }, "audit write failed");
  }
}
