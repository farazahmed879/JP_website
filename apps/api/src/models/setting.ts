import { Schema, Types, model } from "mongoose";

/** Site-wide documents by key, e.g. "navigation" (menus and footer). Validated with Zod. */
const settingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);

export const Setting = model("Setting", settingSchema);
