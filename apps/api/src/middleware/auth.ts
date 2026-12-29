import type { Request, RequestHandler } from "express";
import { siteOrigin } from "../env";
import { ACCESS_COOKIE, readCookie } from "../lib/cookies";
import { type Role, verifyAccessToken } from "../lib/tokens";
import { Session } from "../models/session";
import { User } from "../models/user";
import { HttpError } from "./errors";
import mongoose from "mongoose";

export type AuthUser = { id: string; name: string; email: string; role: Role; sessionId: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- how Express request typing is extended
  namespace Express {
    interface Request {
      /** Set by requireAuth. */
      user?: AuthUser;
    }
  }
}

/**
 * Requires a valid access token (cookie) for a live session. Checking the session on every
 * request means logout and "revoke all sessions" take effect immediately, not after 15 minutes.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = readCookie(req, ACCESS_COOKIE);
  const claims = token ? await verifyAccessToken(token) : null;
  if (!claims) return next(new HttpError(401, "Not signed in"));
  const [live, account] = await Promise.all([
    Session.exists({
      _id: claims.sid,
      user: claims.sub,
      revokedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    }),
    User.findById(claims.sub).select("name email role active").lean(),
  ]);
  if (!live || !account || !account.active) return next(new HttpError(401, "Session ended"));
  req.user = {
    id: claims.sub,
    name: account.name,
    email: account.email,
    role: (account.role as Role) ?? claims.role,
    sessionId: claims.sid,
  };
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) =>
    req.user && roles.includes(req.user.role) ? next() : next(new HttpError(403, "Not allowed"));

/**
 * CSRF protection for cookie-authenticated requests: anything that changes data must come from
 * the site's own origin (browsers always send Origin on POST/PUT/PATCH/DELETE). SameSite=Strict
 * cookies already block cross-site requests; this is the second layer.
 */
export const sameOrigin: RequestHandler = (req, _res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && origin === siteOrigin) return next();
  next(new HttpError(403, "Cross-site request refused"));
};

export function clientIp(req: Request) {
  return req.ip ?? "";
}
