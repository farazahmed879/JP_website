import { Schema, Types, model } from "mongoose";

/**
 * One login = one session. The refresh token rotates on every use; the previous hash is kept so
 * that a stolen, already-used token is recognised (reuse => the whole session is revoked).
 */
const sessionSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    previousHash: { type: String, default: null, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    /** "Remember me" at login: persistent cookie and the long lifetime. */
    persistent: { type: Boolean, default: true },
    ip: String,
    userAgent: String,
  },
  { timestamps: true },
);

// MongoDB deletes expired sessions by itself.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = model("Session", sessionSchema);
