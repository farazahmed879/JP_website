import { Schema, Types, model } from "mongoose";

/**
 * A reusable section saved from the page builder ("custom component"), shared by every admin.
 * `section` is a full section validated with the shared Zod schema, stored as a plain document;
 * inserting it into a page copies it with a fresh id.
 */
const sectionTemplateSchema = new Schema(
  {
    name: { type: String, required: true },
    /** Section type it is built on, e.g. "customBlock" or "pageBanner". */
    baseType: { type: String, required: true },
    /** Label of the template it was customized from, e.g. "Page Banner". */
    baseLabel: { type: String, required: true },
    version: { type: Number, default: 1 },
    section: { type: Schema.Types.Mixed, required: true },
    createdBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);
sectionTemplateSchema.index({ createdAt: -1 });

export const SectionTemplate = model("SectionTemplate", sectionTemplateSchema);
