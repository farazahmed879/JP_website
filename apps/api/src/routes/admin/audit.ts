import { Router } from "express";
import { AuditLog } from "../../models/audit";
import { paging } from "./util";

/** Activity log (admins only). */
export const auditRouter = Router();

auditRouter.get("/", async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ at: -1 }).skip(skip).limit(limit).populate("user", "email name").lean(),
    AuditLog.countDocuments(),
  ]);
  res.json({ items, total, page, limit });
});
