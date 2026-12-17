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
/**
 * JSON round trip: Zod 4.6 adds a "~standard" object with functions to the result, and only plain
 * data may be passed to the (client) admin forms.
 */
const toJson = (schema: z.ZodType) =>
  JSON.parse(
    JSON.stringify(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" })),
  ) as JsonSchema;

const collection = <T extends z.ZodObject>(s: T) =>
  s.omit({ id: true }).extend({ hidden: z.boolean().optional() });

export const adminSchemas = {
  page: () => toJson(pageContentSchema),
  navigation: () => toJson(navigationSchema),
  caseStudy: () => toJson(collection(caseStudySchema)),
  clientLogo: () => toJson(collection(clientLogoSchema)),
};

/**
 * Collections that page sections show, keyed by section type. The page editor lists them inside
 * that section, so the logos and cards are managed where they appear on the page.
 */
export const sectionCollections = () => ({
  clientLogos: {
    endpoint: "/admin/client-logos",
    schema: adminSchemas.clientLogo(),
    title: "Logos in this strip",
    description:
      "Upload, reorder or hide the logos here. They are saved to the site right away, without Publish, and show on every page that has this section.",
    noun: "logo",
  },
  caseStudies: {
    endpoint: "/admin/case-studies",
    schema: adminSchemas.caseStudy(),
    title: "Case study cards",
    description:
      "Add, reorder or hide the cards here. They are saved to the site right away, without Publish, and show on every page that has this section.",
    noun: "case study",
  },
});
