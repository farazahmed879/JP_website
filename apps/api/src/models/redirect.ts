import { Schema, Types, model } from "mongoose";

/** Old URL -> new URL, managed in the admin (validated with redirectSchema from @jp/schemas). */
const redirectSchema = new Schema(
  {
    from: { type: String, required: true, unique: true },
    to: { type: String, required: true },
    permanent: { type: Boolean, default: true },
    updatedBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export const RedirectModel = model("Redirect", redirectSchema);
