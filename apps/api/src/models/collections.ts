import { Schema, model } from "mongoose";

const image = {
  src: { type: String, required: true },
  width: { type: Number, required: true },
  height: { type: Number, required: true },
  alt: String,
};

/** "Success stories" cards. `order` sets the slider order. */
const caseStudySchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    order: { type: Number, default: 0, index: true },
    hidden: { type: Boolean, default: false },
    client: { type: String, required: true },
    image: { type: image, required: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    pdfUrl: { type: String, required: true },
  },
  { timestamps: true },
);
export const CaseStudyModel = model("CaseStudy", caseStudySchema);

/** Logos in the "Trusted By Our Prestigious Clients" strip. */
const clientLogoSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    order: { type: Number, default: 0, index: true },
    hidden: { type: Boolean, default: false },
    name: String,
    image: { type: image, required: true },
  },
  { timestamps: true },
);
export const ClientLogoModel = model("ClientLogo", clientLogoSchema);
