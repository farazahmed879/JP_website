import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { logger } from "./logger";
import { errorHandler, notFound } from "./middleware/errors";
import { healthRouter } from "./routes/health";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // Requests arrive through Caddy and the Next.js rewrite: trust one proxy hop for client IPs
  // (needed for accurate rate limiting in Phase 3).
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/api/health" } }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api/health", healthRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
