import type { z } from "zod";
import { HttpError } from "./errors";

/**
 * Parse with a Zod schema or throw a 400 whose `details` map each field to its first message
 * (the shape the site's forms display under each field).
 */
export function parseOr400<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const details: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.map(String).join(".") || "_";
    details[key] ??= issue.message;
  }
  throw new HttpError(400, "Invalid data", details);
}
