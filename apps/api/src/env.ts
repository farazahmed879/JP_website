import { fileURLToPath } from "node:url";
import { z } from "zod";

// Local dev: read the repo-root .env. In Docker the variables come from the environment.
if (process.env.NODE_ENV !== "production") {
  try {
    process.loadEnvFile(new URL("../../../.env", import.meta.url));
  } catch {
    // no .env file: fall back to defaults below
  }
}

const secret = z.string().min(32, "must be at least 32 characters (generate a random one)");

/** Optional setting: empty (as Docker passes unset ones) means not set. */
const optional = <T extends z.ZodType>(type: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), type.optional());

/** One or more email addresses separated by commas. */
const emailList = z
  .string()
  .transform((v) =>
    v
      .split(",")
      .map((address) => address.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.email()).min(1));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(4100),
  DATABASE_URL: z
    .string()
    .regex(/^mongodb(\+srv)?:\/\//, "must be a MongoDB connection string (mongodb+srv://...)"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  /** Signs the short-lived access tokens (HS256). */
  JWT_ACCESS_SECRET: secret,
  /** Shared with Next.js: lets the API ask it to rebuild pages after a publish. */
  REVALIDATE_SECRET: secret,
  /** Public origin of the site; state-changing requests from any other origin are refused. */
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** How the API reaches Next.js (Docker service name in production). */
  WEB_INTERNAL_URL: z.url().default("http://localhost:3000"),
  /** Uploaded files: <dir>/media is public (images), <dir>/private is never served directly (CVs). */
  STORAGE_DIR: z.string().default(fileURLToPath(new URL("../../../storage", import.meta.url))),

  /** Mail server for notifications about new enquiries. Not set: they are only in the admin. */
  SMTP_HOST: optional(z.string()),
  SMTP_PORT: z.preprocess((v) => v || undefined, z.coerce.number().int().positive().default(587)),
  SMTP_USER: optional(z.string()),
  SMTP_PASS: optional(z.string()),
  /** Sender address. Default: SMTP_USER. */
  MAIL_FROM: optional(z.email()),
  /** Who is told about new enquiries, and (default: the same people) job applications. */
  MAIL_TO: optional(emailList),
  MAIL_TO_CAREERS: optional(emailList),

  /** Optional server-only Google Analytics 4 & Search Console API credentials (never sent to clients). */
  GA4_PROPERTY_ID: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
  GSC_SITE_URL: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
  GOOGLE_SERVICE_ACCOUNT_JSON: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const siteOrigin = new URL(env.NEXT_PUBLIC_SITE_URL).origin;
