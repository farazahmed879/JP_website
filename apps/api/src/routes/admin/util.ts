import { z } from "zod";
import { parseOr400 } from "../../middleware/validate";

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

/** ?page=&limit= -> skip/limit, validated. */
export function paging(query: unknown) {
  const { page, limit } = parseOr400(pageQuery, query);
  return { page, limit, skip: (page - 1) * limit };
}

export const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id");
