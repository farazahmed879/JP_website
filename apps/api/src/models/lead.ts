import { FORM_CATEGORIES } from "@jp/schemas";
import { Schema, model } from "mongoose";

const leadStatus = { type: String, enum: ["new", "read", "archived"], default: "new", index: true };
const meta = { ip: String, userAgent: String, page: String };
const formSource = {
  formCategory: { type: String, enum: FORM_CATEGORIES, index: true },
  formName: { type: String, index: true },
  sourcePage: { type: String, index: true },
};
const attribution = {
  utmSource: String,
  utmMedium: String,
  utmCampaign: String,
  utmTerm: String,
  utmContent: String,
  referrer: String,
  firstLandingPage: String,
  conversionPage: String,
  sourceLabel: { type: String, index: true },
};

const attachmentSchema = new Schema(
  {
    fieldKey: { type: String, required: true },
    label: String,
    file: { type: String, required: true },
    originalName: String,
    mime: String,
    size: Number,
  },
  { _id: false },
);

/** Contact form and "Become a partner" enquiries. */
const leadSchema = new Schema(
  {
    kind: { type: String, enum: ["contact", "partner"], required: true, index: true },
    fullName: { type: String, required: true },
    companyName: String,
    email: { type: String, required: true },
    phone: { type: String, required: true },
    message: String,
    status: leadStatus,
    note: String,
    meta,
    ...formSource,
    customFields: Schema.Types.Mixed,
    attachments: { type: [attachmentSchema], default: undefined },
    attribution: { type: attribution, required: false },
  },
  { timestamps: true },
);
leadSchema.index({ createdAt: -1 });
export const Lead = model("Lead", leadSchema);

/** "Join our team" applications. The CV is stored privately and only admins can download it. */
const careerSchema = new Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    location: { type: String, required: true },
    expertise: { type: String, required: true },
    lastRole: { type: String, required: true },
    experience: { type: String, required: true },
    resume: {
      file: { type: String, required: true },
      originalName: String,
      mime: String,
      size: Number,
    },
    status: leadStatus,
    note: String,
    meta,
    ...formSource,
    customFields: Schema.Types.Mixed,
    attachments: { type: [attachmentSchema], default: undefined },
  },
  { timestamps: true },
);
careerSchema.index({ createdAt: -1 });
export const CareerApplication = model("CareerApplication", careerSchema);
