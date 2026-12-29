import { STORED_USER_ROLES } from "@jp/schemas";
import { Schema, model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    /** Sign-in ID: an email address or a plain username (e.g. "admin"). */
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    /** Team role used for audit attribution across all Admin Panel actions. */
    role: { type: String, enum: STORED_USER_ROLES, required: true, default: "manager" },
    active: { type: Boolean, default: true },
    /** Brute-force protection: failed logins in a row and the lock end. */
    failedLogins: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
    /** Set for a default or admin-assigned password; cleared when the user picks their own. */
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);

/** Public shape of a user (never the hash or lock fields). */
export function toPublicUser(u: {
  _id: unknown;
  email: string;
  name: string;
  role: string;
  active: boolean;
  lastLoginAt?: Date | null;
  mustChangePassword?: boolean | null;
}) {
  return {
    id: String(u._id),
    email: u.email,
    name: u.name,
    role: u.role,
    active: u.active,
    lastLoginAt: u.lastLoginAt ?? null,
    mustChangePassword: u.mustChangePassword === true,
  };
}
