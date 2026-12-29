import { Router } from "express";
import mongoose from "mongoose";
import { AuditLog } from "../../models/audit";
import { CareerApplication, Lead } from "../../models/lead";
import { Media } from "../../models/media";
import { PageModel } from "../../models/page";

/** Numbers for the admin dashboard. Recent activity only for admins (it is their log). */
export const summaryRouter = Router();

/** Unread entries per form, for the sidebar and inbox numbers. */
summaryRouter.get("/unread", async (_req, res) => {
  const [contact, partner, career] = await Promise.all([
    Lead.countDocuments({ status: "new", kind: "contact" }),
    Lead.countDocuments({ status: "new", kind: "partner" }),
    CareerApplication.countDocuments({ status: "new" }),
  ]);
  res.json({ contact, partner, career });
});

summaryRouter.get("/", async (req, res) => {
  const isAdmin = req.user!.role === "admin";
  const [pages, drafts, newLeads, newCareers, media, recent] = await Promise.all([
    PageModel.countDocuments(),
    PageModel.countDocuments({ draft: mongoose.trusted({ $type: "object" }) }),
    Lead.countDocuments({ status: "new" }),
    CareerApplication.countDocuments({ status: "new" }),
    Media.countDocuments(),
    isAdmin
      ? AuditLog.find().sort({ at: -1 }).limit(8).populate("user", "email name").lean()
      : Promise.resolve([]),
  ]);
  res.json({ pages, drafts, newLeads, newCareers, media, recent });
});
