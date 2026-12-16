import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "./logger";

// Security defaults for every query:
// - sanitizeFilter wraps user-supplied `$` operators in $eq, blocking NoSQL injection
//   (e.g. a login body of { "password": { "$gt": "" } }).
// - strictQuery ignores filter fields that are not in the schema.
mongoose.set("sanitizeFilter", true);
mongoose.set("strictQuery", true);

const conn = mongoose.connection;
conn.on("disconnected", () => logger.warn("MongoDB disconnected"));
conn.on("reconnected", () => logger.info("MongoDB reconnected"));
conn.on("error", (err) => logger.error({ err }, "MongoDB error"));

/** Connect once at startup. The driver reconnects by itself after network blips. */
export async function connectDb() {
  await mongoose.connect(env.DATABASE_URL, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10, // plenty for a company site; keeps Atlas connection count low
  });
  logger.info({ db: conn.name }, "MongoDB connected");
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

export function isDbReady() {
  return conn.readyState === mongoose.ConnectionStates.connected;
}
