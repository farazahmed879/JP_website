import { IBM_Plex_Sans } from "next/font/google";
import "@/styles/site.css";

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

/**
 * Isolated preview layout for Header & Footer Studio iframes: loads real site typography and
 * site.css without rendering the live site's duplicate Header/Footer or any tracking scripts.
 */
export default function NavPreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plex.variable} suppressHydrationWarning>
      <body suppressHydrationWarning style={{ margin: 0, background: "#f2f4f0" }}>
        {children}
      </body>
    </html>
  );
}
