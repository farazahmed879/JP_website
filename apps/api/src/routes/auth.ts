import { Router } from "express";
import { z } from "zod";
import { audit } from "../lib/audit";
import { REFRESH_COOKIE, clearAuthCookies, readCookie, setAuthCookies } from "../lib/cookies";
import { DUMMY_HASH, LOGIN_ID, PASSWORD_MIN, hashPassword, verifyPassword } from "../lib/password";
import {
  REFRESH_TTL_SECONDS,
  type Role,
  SHORT_SESSION_SECONDS,
  hashToken,
  newRefreshToken,
  signAccessToken,
} from "../lib/tokens";
import { requireAuth, sameOrigin } from "../middleware/auth";
import { HttpError } from "../middleware/errors";
import { loginLimiter, refreshLimiter } from "../middleware/rateLimit";
import { parseOr400 } from "../middleware/validate";
import { Session } from "../models/session";
import { User, toPublicUser } from "../models/user";
import mongoose, { type Types } from "mongoose";

export const authRouter = Router();
authRouter.use(sameOrigin);

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
/** A refresh token used again within this window is a parallel request (two tabs), not theft. */
const ROTATION_GRACE_MS = 10_000;

const loginSchema = z.object({
  /** Email or username. */
  email: z.string().trim().toLowerCase().max(254).regex(LOGIN_ID),
  password: z.string().min(1).max(200),
  /** "Remember me": stay signed in for 7 days, also after closing the browser. */
  remember: z.boolean().optional().default(false),
});

async function startSession(
  res: import("express").Response,
  req: import("express").Request,
  user: { _id: Types.ObjectId; role: string },
  persistent: boolean,
) {
  const refresh = newRefreshToken();
  const lifetime = persistent ? REFRESH_TTL_SECONDS : SHORT_SESSION_SECONDS;
  const session = await Session.create({
    user: user._id,
    tokenHash: hashToken(refresh),
    persistent,
    expiresAt: new Date(Date.now() + lifetime * 1000),
    ip: req.ip,
    userAgent: req.get("user-agent")?.slice(0, 300),
  });
  const access = await signAccessToken({
    sub: String(user._id),
    role: user.role as Role,
    sid: String(session._id),
  });
  setAuthCookies(res, access, refresh, persistent);
}

authRouter.post("/login", loginLimiter, async (req, res) => {
  const { email, password, remember } = parseOr400(loginSchema, req.body);
  const user = await User.findOne({ email }).select("+passwordHash +failedLogins +lockedUntil");
  const invalid = new HttpError(401, "Invalid email/username or password");

  if (!user) {
    await verifyPassword(password, DUMMY_HASH); // same timing as a real check
    await audit(req, "auth.login_failed", undefined, { email });
    throw invalid;
  }
  if (!user.active || (user.lockedUntil && user.lockedUntil > new Date())) {
    await verifyPassword(password, DUMMY_HASH);
    await audit(req, "auth.login_blocked", `user:${user.id}`, {
      userId: user.id,
      email,
      actorName: user.name,
      actorRole: user.role,
    });
    throw invalid;
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    user.failedLogins = (user.failedLogins ?? 0) + 1;
    if (user.failedLogins >= MAX_FAILED) {
      user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000);
      user.failedLogins = 0;
    }
    await user.save();
    await audit(req, "auth.login_failed", `user:${user.id}`, {
      userId: user.id,
      email,
      actorName: user.name,
      actorRole: user.role,
    });
    throw invalid;
  }

  user.failedLogins = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date();
  await user.save();
  await startSession(res, req, user, remember);
  await audit(req, "auth.login", `user:${user.id}`, {
    userId: user.id,
    email,
    actorName: user.name,
    actorRole: user.role,
  });
  res.json({ user: toPublicUser(user) });
});

/** Swap the refresh token for a new pair. A token that was already used revokes its session. */
authRouter.post("/refresh", refreshLimiter, async (req, res) => {
  const raw = readCookie(req, REFRESH_COOKIE);
  if (!raw) throw new HttpError(401, "Not signed in");
  const hash = hashToken(raw);
  const now = new Date();

  const session = await Session.findOne({
    tokenHash: hash,
    revokedAt: null,
    expiresAt: mongoose.trusted({ $gt: now }),
  });
  if (!session) {
    const reused = await Session.findOne({ previousHash: hash, revokedAt: null });
    if (reused) {
      if (now.getTime() - reused.updatedAt.getTime() < ROTATION_GRACE_MS) {
        throw new HttpError(409, "Token already rotated; retry with the new cookie");
      }
      reused.revokedAt = now;
      await reused.save();
      await audit(req, "auth.refresh_reuse", `session:${reused.id}`, {
        userId: String(reused.user),
      });
    }
    clearAuthCookies(res);
    throw new HttpError(401, "Session ended");
  }

  const user = await User.findById(session.user);
  if (!user || !user.active) {
    session.revokedAt = now;
    await session.save();
    clearAuthCookies(res);
    throw new HttpError(401, "Session ended");
  }

  const refresh = newRefreshToken();
  session.previousHash = hash;
  session.tokenHash = hashToken(refresh);
  await session.save();
  const access = await signAccessToken({ sub: user.id, role: user.role as Role, sid: session.id });
  setAuthCookies(res, access, refresh, session.persistent !== false);
  res.json({ user: toPublicUser(user) });
});

authRouter.post("/logout", async (req, res) => {
  const raw = readCookie(req, REFRESH_COOKIE);
  if (raw) {
    const session = await Session.findOneAndUpdate(
      { tokenHash: hashToken(raw), revokedAt: null },
      { revokedAt: new Date() },
    );
    if (session) {
      const account = await User.findById(session.user).select("name email role").lean();
      await audit(req, "auth.logout", `session:${session.id}`, {
        userId: String(session.user),
        email: account?.email,
        actorName: account?.name,
        actorRole: account?.role,
      });
    }
  }
  clearAuthCookies(res);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user!.id);
  if (!user || !user.active) throw new HttpError(401, "Not signed in");
  res.json({ user: toPublicUser(user) });
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(PASSWORD_MIN, `At least ${PASSWORD_MIN} characters`).max(200),
});

/** Change your own password; every other session of yours is signed out. */
authRouter.post("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = parseOr400(passwordSchema, req.body);
  const user = await User.findById(req.user!.id).select("+passwordHash");
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new HttpError(400, "Invalid data", { currentPassword: "Current password is wrong" });
  }
  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  await user.save();
  await Session.updateMany(
    { user: user._id, _id: mongoose.trusted({ $ne: req.user!.sessionId }), revokedAt: null },
    { revokedAt: new Date() },
  );
  await audit(req, "auth.password_changed", `user:${user.id}`);
  res.status(204).end();
});
