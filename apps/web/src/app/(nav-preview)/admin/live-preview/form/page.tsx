import { FormPreviewFrame } from "@/components/admin/FormPreviewFrame";

export const dynamic = "force-dynamic";

export default async function FormLivePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return <FormPreviewFrame initialFormId={id || "home-main-cta"} />;
}
