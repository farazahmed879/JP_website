import { Schema, model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    /** admin: everything incl. users; editor: content, media and leads. */
    role: { type: String, enum: ["admin", "editor"], required: true, default: "editor" },
    active: { type: Boolean, default: true },
    /** Brute-force protection: failed logins in a row and the lock end. */
    failedLogins: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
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
}) {
  return {
    id: String(u._id),
    email: u.email,
    name: u.name,
    role: u.role,
    active: u.active,
    lastLoginAt: u.lastLoginAt ?? null,
  };
}
