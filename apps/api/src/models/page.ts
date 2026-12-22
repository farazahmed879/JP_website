import { Schema, Types, model } from "mongoose";

/**
 * A page: the published content the site shows, and an optional draft the admin is working on.
 * Content (seo, wrapperClass, sections) is validated with the shared Zod schema before saving,
 * so it is stored as a plain sub-document here.
 */
const pageSchema = new Schema(
  {
    // "" = home (Mongoose treats "" as missing, so no `required` here), "products/idc-adaptor"
    slug: { type: String, default: "", unique: true },
    title: { type: String, required: true }, // admin label
    published: { type: Schema.Types.Mixed, required: true },
    draft: { type: Schema.Types.Mixed, default: null },
    version: { type: Number, default: 1 },
    publishedAt: { type: Date, default: () => new Date() },
    publishedBy: { type: Types.ObjectId, ref: "User", default: null },
    draftUpdatedAt: { type: Date, default: null },
    draftUpdatedBy: { type: Types.ObjectId, ref: "User", default: null },
    /** Hidden from the site (404, not in the sitemap); the content is kept. Never the home page. */
    hidden: { type: Boolean, default: false },
    /** Created in the admin and not published yet: kept hidden until the first publish. */
    pendingFirstPublish: { type: Boolean, default: false },
    /** Menu links chosen at creation (NavPlacement[]), added to the navigation on first publish. */
    pendingNav: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, minimize: false },
);

export const PageModel = model("Page", pageSchema);

/** Every published version, for history and restore. */
const pageVersionSchema = new Schema(
  {
    slug: { type: String, default: "" },
    version: { type: Number, required: true },
    content: { type: Schema.Types.Mixed, required: true },
    publishedAt: { type: Date, required: true },
    publishedBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { minimize: false },
);
pageVersionSchema.index({ slug: 1, version: -1 }, { unique: true });

export const PageVersion = model("PageVersion", pageVersionSchema);
