import type { Metadata } from "next";
import { CollectionManager } from "@/components/admin/screens/CollectionManager";
import { adminSchemas } from "@/lib/admin-schemas";

export const metadata: Metadata = { title: "Client logos" };

export default function ClientLogosPage() {
  return (
    <CollectionManager
      endpoint="/admin/client-logos"
      schema={adminSchemas.clientLogo()}
      title="Client logos"
      description="The “Trusted by our prestigious clients” logo strip, in this order. Changes go live when you save."
      noun="logo"
    />
  );
}
