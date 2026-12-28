import { Router } from "express";
import { requireAuth, requireRole, sameOrigin } from "../../middleware/auth";
import { adminLimiter } from "../../middleware/rateLimit";
import { auditRouter } from "./audit";
import { caseStudiesRouter, clientLogosRouter } from "./collections";
import { careersAdminRouter, leadsAdminRouter } from "./leads";
import { livePreviewRouter } from "./live-preview";
import { marketingAdminRouter } from "./marketing";
import { mediaRouter } from "./media";
import { pagesRouter } from "./pages";
import { redirectsRouter } from "./redirects";
import { summaryRouter } from "./summary";
import { settingsRouter } from "./settings";
import { templatesRouter } from "./templates";
import { usersRouter } from "./users";

/** Everything the admin panel uses. Signed-in users only; editors and admins unless noted. */
export const adminRouter = Router();

adminRouter.use(adminLimiter, sameOrigin, requireAuth);
adminRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

adminRouter.use("/summary", summaryRouter);
adminRouter.use("/pages/live-preview", livePreviewRouter);
adminRouter.use("/pages", pagesRouter);
adminRouter.use("/templates", templatesRouter);
adminRouter.use("/redirects", redirectsRouter);
adminRouter.use("/marketing", marketingAdminRouter);
adminRouter.use("/settings", settingsRouter);
adminRouter.use("/case-studies", caseStudiesRouter);
adminRouter.use("/client-logos", clientLogosRouter);
adminRouter.use("/media", mediaRouter);
adminRouter.use("/leads", leadsAdminRouter);
adminRouter.use("/careers", careersAdminRouter);
adminRouter.use("/users", requireRole("admin"), usersRouter);
adminRouter.use("/audit", requireRole("admin"), auditRouter);
