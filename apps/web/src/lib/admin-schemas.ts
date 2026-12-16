import "server-only";
import {
  caseStudySchema,
  clientLogoSchema,
  navigationSchema,
  pageContentSchema,
} from "@jp/schemas";
import { z } from "zod";
import type { JsonSchema } from "@/components/admin/SchemaForm";

/**
 * JSON Schemas for the admin forms, made on the server from the same Zod schemas the API validates
 * with, so the browser gets plain JSON instead of the Zod library.
 */
const toJson = (schema: z.ZodType) =>
  z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as JsonSchema;

const collection = <T extends z.ZodObject>(s: T) =>
  s.omit({ id: true }).extend({ hidden: z.boolean().optional() });

export const adminSchemas = {
  page: () => toJson(pageContentSchema),
  navigation: () => toJson(navigationSchema),
  caseStudy: () => toJson(collection(caseStudySchema)),
  clientLogo: () => toJson(collection(clientLogoSchema)),
};
