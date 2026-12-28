import type { Request } from "express";
import { logger } from "../logger";
import { AuditLog } from "../models/audit";

/** Record an action with actor name & role attribution. Never throws. */
export async function audit(
  req: Request,
  action: string,
  target?: string,
  extra?: {
    userId?: string;
    email?: string;
    actorName?: string;
    actorRole?: string;
    meta?: Record<string, unknown>;
  },
) {
  try {
    await AuditLog.create({
      user: extra?.userId ?? req.user?.id ?? null,
      actorName: extra?.actorName ?? req.user?.name,
      actorRole: extra?.actorRole ?? req.user?.role,
      email: extra?.email ?? req.user?.email,
      action,
      target,
      ip: req.ip,
      meta: extra?.meta,
    });
  } catch (err) {
    logger.error({ err, action }, "audit write failed");
  }
}
