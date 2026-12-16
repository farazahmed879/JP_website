import type { Server } from "node:http";
import { createApp } from "./app";
import { connectDb, disconnectDb } from "./db";
import { ensureStorage } from "./lib/storage";
import { env } from "./env";
import { logger } from "./logger";

async function main() {
  // Fail fast if the database is unreachable; Docker restarts the container.
  await connectDb();
  await ensureStorage();

  // Express 5 calls this callback with an error when listening fails (e.g. port already in use).
  const server: Server = createApp().listen(env.API_PORT, (err?: Error) => {
    if (err) {
      if ((err as NodeJS.ErrnoException).code === "EADDRINUSE") {
        logger.fatal(
          `Port ${env.API_PORT} is already in use: another API instance is probably still running ` +
            `(an earlier "pnpm dev"?). Stop it, or set API_PORT in .env (and API_INTERNAL_URL to match).`,
        );
      } else {
        logger.fatal({ err }, `Could not start API on port ${env.API_PORT}`);
      }
      process.exit(1);
    }
    logger.info(`API listening on http://localhost:${env.API_PORT}`);
  });

  // Graceful shutdown so Docker restarts never cut requests mid-way.
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => {
      logger.info(`${signal} received, shutting down`);
      setTimeout(() => process.exit(1), 10_000).unref();
      server.close(async () => {
        await disconnectDb();
        process.exit(0);
      });
    });
  }
}

main().catch((err) => {
  logger.fatal({ err }, "API failed to start");
  process.exit(1);
});
