import { FORM_FIELD_TYPES } from "@jp/schemas";
import { Schema, model } from "mongoose";

const formFieldSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: FORM_FIELD_TYPES, required: true },
    placeholder: String,
    required: { type: Boolean, default: false },
    builtIn: Boolean,
    options: [String],
    multiple: Boolean,
    accept: String,
  },
  { _id: false },
);

/**
 * Editable configuration for each website form placement (`formConfigs` collection):
 * custom recipient email routing, editable fields, dropdown options, and single/multi-select mode.
 */
const formConfigModelSchema = new Schema(
  {
    formId: { type: String, required: true, unique: true, trim: true },
    recipientEmails: { type: [String], default: [] },
    heading: String,
    subheading: String,
    insigniaUrl: String,
    submitLabel: String,
    fields: { type: [formFieldSchema], required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "formConfigs" },
);

export const FormConfigModel = model("FormConfig", formConfigModelSchema);
