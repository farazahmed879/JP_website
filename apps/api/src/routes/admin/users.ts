import { userRoleSchema } from "@jp/schemas";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { LOGIN_ID, PASSWORD_MIN, hashPassword } from "../../lib/password";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { Session } from "../../models/session";
import { User, toPublicUser } from "../../models/user";
import { objectId } from "./util";

/** Admin user accounts (accessible to all authenticated team roles). */
export const usersRouter = Router();

const role = userRoleSchema;
const password = z.string().min(PASSWORD_MIN, `At least ${PASSWORD_MIN} characters`).max(200);

/** Never leave the site without an active admin. */
async function assertAnotherAdmin(exceptId: string) {
  const others = await User.countDocuments({
    _id: mongoose.trusted({ $ne: exceptId }),
    role: "admin",
    active: true,
  });
  if (others === 0) throw new HttpError(409, "There must be at least one active admin");
}

const revokeSessions = (userId: string) =>
  Session.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });

usersRouter.get("/", async (_req, res) => {
  const users = await User.find().sort({ createdAt: 1 }).lean();
  res.json({ users: users.map(toPublicUser) });
});

usersRouter.post("/", async (req, res) => {
  const data = parseOr400(
    z.object({
      email: z
        .string()
        .trim()
        .toLowerCase()
        .max(254)
        .regex(LOGIN_ID, "Enter an email address or a username (3-32 letters, digits, . _ -)"),
      name: z.string().trim().min(1).max(100),
      role,
      password,
    }),
    req.body,
  );
  // The admin chose this password, so the new user is asked to replace it.
  const user = await User.create({
    ...data,
    passwordHash: await hashPassword(data.password),
    mustChangePassword: true,
  });
  await audit(req, "user.create", `user:${user.id}`, { meta: { role: data.role } });
  res.status(201).json({ user: toPublicUser(user) });
});

usersRouter.patch("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const data = parseOr400(
    z.object({
      name: z.string().trim().min(1).max(100).optional(),
      role: role.optional(),
      active: z.boolean().optional(),
    }),
    req.body,
  );
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "Not found");
  const losesAdmin =
    user.role === "admin" &&
    user.active &&
    ((data.role !== undefined && data.role !== "admin") || data.active === false);
  if (losesAdmin) await assertAnotherAdmin(id);
  Object.assign(user, data);
  await user.save();
  if (data.active === false || data.role) await revokeSessions(id); // new rights on next login
  await audit(req, "user.update", `user:${id}`, { meta: data });
  res.json({ user: toPublicUser(user) });
});

/** Set a new password for someone (they are signed out everywhere). */
usersRouter.post("/:id/password", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const { password: pw } = parseOr400(z.object({ password }), req.body);
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "Not found");
  user.passwordHash = await hashPassword(pw);
  user.mustChangePassword = true;
  await user.save();
  await revokeSessions(id);
  await audit(req, "user.password_reset", `user:${id}`);
  res.status(204).end();
});

usersRouter.delete("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  if (id === req.user!.id) throw new HttpError(409, "You cannot delete your own account");
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "Not found");
  if (user.role === "admin" && user.active) await assertAnotherAdmin(id);
  await user.deleteOne();
  await revokeSessions(id);
  await audit(req, "user.delete", `user:${id}`, { meta: { email: user.email } });
  res.status(204).end();
});
