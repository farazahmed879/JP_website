import { slugSchema } from "@jp/schemas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageEditor } from "@/components/admin/PageEditor";
import { adminSchemas, sectionCollections } from "@/lib/admin-schemas";

export const metadata: Metadata = { title: "Edit page" };

type Props = { searchParams: Promise<{ slug?: string | string[] }> };

/** /admin/pages/edit?slug=services ("" = home page, so the slug is a query, not a path). */
export default async function EditPage({ searchParams }: Props) {
  const { slug = "" } = await searchParams;
  const parsed = slugSchema.safeParse(typeof slug === "string" ? slug : "");
  if (!parsed.success) notFound();
  return (
    <PageEditor
      key={parsed.data}
      slug={parsed.data}
      schema={adminSchemas.page()}
      collections={sectionCollections()}
    />
  );
}
