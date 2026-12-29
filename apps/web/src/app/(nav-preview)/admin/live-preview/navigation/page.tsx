import { NavPreviewFrame, type NavPreviewArea } from "@/components/admin/NavPreviewFrame";
import { getNavigation } from "@/content";
import "@/styles/site/live-preview.css";

export const dynamic = "force-dynamic";

export default async function NavigationLivePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>;
}) {
  const { area } = await searchParams;
  const initialArea: NavPreviewArea = area === "header" || area === "footer" ? area : "both";
  const navigation = await getNavigation();

  return (
    <NavPreviewFrame
      initialArea={initialArea}
      initialNavigation={navigation}
      year={new Date().getFullYear()}
    />
  );
}
