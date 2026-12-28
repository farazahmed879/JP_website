import { Schema, Types, model } from "mongoose";

/** Who changed what, and when. Kept for one year. */
const auditSchema = new Schema({
  at: { type: Date, default: () => new Date() },
  user: { type: Types.ObjectId, ref: "User", default: null },
  actorName: String,
  actorRole: String,
  email: String,
  action: { type: String, required: true }, // e.g. "page.publish", "auth.login_failed"
  target: String, // e.g. "page:services"
  ip: String,
  meta: Schema.Types.Mixed,
});
auditSchema.index({ at: -1 });
auditSchema.index({ at: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

export const AuditLog = model("AuditLog", auditSchema);
