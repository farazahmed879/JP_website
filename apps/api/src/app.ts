import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { MEDIA_DIR } from "./lib/storage";
import { logger } from "./logger";
import { errorHandler, notFound } from "./middleware/errors";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { contentRouter } from "./routes/content";
import { healthRouter } from "./routes/health";
import { leadsRouter } from "./routes/leads";
import { publicMarketingRouter } from "./routes/public-marketing";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // Requests arrive through Caddy and the Next.js rewrite: trust one proxy hop for client IPs
  // (rate limits and audit logs use them).
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/api/health" } }));
  app.use(express.json({ limit: "1mb" })); // page drafts can be large; uploads use multer

  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/content", contentRouter);
  app.use("/api/public/marketing", publicMarketingRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api", leadsRouter);

  // Uploaded images. File names are random and never reused, so they can be cached forever.
  app.use(
    "/media",
    express.static(MEDIA_DIR, {
      index: false,
      dotfiles: "deny",
      immutable: true,
      maxAge: "365d",
      setHeaders: (res) => res.set("Cross-Origin-Resource-Policy", "same-site"),
    }),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
