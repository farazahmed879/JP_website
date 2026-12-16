import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site";

/**
 * Default social sharing image (1200×630), used by pages without their own "Social sharing image".
 * Rendered once at build time.
 */
export const dynamic = "force-static";

export async function GET() {
  const logo = await readFile(join(process.cwd(), "public/assets/images/jp_logo.svg"), "utf8");
  const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "linear-gradient(135deg, #ffffff 0%, #f5f5f5 60%, #e7f6ec 100%)",
        color: "#1e1e1e",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- rendered to PNG by next/og */}
      <img src={logoSrc} width={462} height={104} />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }}>
          Your success partner for technology execution
        </div>
        <div style={{ marginTop: 24, fontSize: 30, color: "#4a4f49" }}>
          Software development · Enterprise platforms · Resource augmentation
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            width: 160,
            height: 8,
            borderRadius: 4,
            background: "linear-gradient(90deg, #7dba28, #0ca539)",
          }}
        />
        <div style={{ fontSize: 26, color: "#4a4f49" }}>
          {`${new URL(siteConfig.url).host} · Dubai, UAE`}
        </div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
