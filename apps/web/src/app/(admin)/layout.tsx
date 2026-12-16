import type { Metadata, Viewport } from "next";
import "@/styles/admin.css";

/** Root layout of the admin panel: its own small stylesheet, none of the site theme. */
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Jami Partners" },
  robots: { index: false, follow: false },
  icons: { icon: "/assets/images/favicon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="adm">{children}</body>
    </html>
  );
}
