import { Schema, Types, model } from "mongoose";

/** Images uploaded in the admin. Files live in STORAGE_DIR/media, served at /media/<file>. */
const mediaSchema = new Schema(
  {
    file: { type: String, required: true, unique: true }, // random name + extension
    originalName: String,
    mime: { type: String, required: true },
    size: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    alt: { type: String, default: "" },
    uploadedBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
mediaSchema.virtual("src").get(function () {
  return `/media/${this.file}`;
});

export const Media = model("Media", mediaSchema);
