import { pino } from "pino";
import { env, isProd } from "./env";

export const logger = pino({
  level: env.LOG_LEVEL,
  // Never log credentials or tokens.
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    "res.headers['set-cookie']",
    "*.password",
    "*.pass",
  ],
  ...(isProd ? {} : { transport: { target: "pino-pretty", options: { colorize: true } } }),
});
