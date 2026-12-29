import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import type { CSSProperties } from "react";
import { Img } from "@/components/ui/Img";
import { Marquee } from "@/components/ui/Marquee";
import { getClientLogos } from "@/content";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";

/**
 * "Trusted By Our Prestigious Clients" logo strip (.gientSec). Every logo fits inside the
 * same box with the same gap on each side (see .jp-logo-strip in additions.css). Speed and logo
 * height come from the section's "Slider & logo size" settings in the admin.
 */
export async function ClientLogos({
  section,
  preview = false,
}: {
  section: SectionOf<"clientLogos">;
  preview?: boolean;
}) {
  const logos = await getClientLogos();
  const slider = section.slider;
  const sizes = {
    ...backgroundStyle(section.background),
    "--jp-logo-h": `${slider?.logoHeight ?? 70}px`,
    "--jp-logo-h-mobile": `${slider?.mobileLogoHeight ?? 70}px`,
  } as CSSProperties;
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const strip = inspectable(section.componentStyles, "slider", "Logo Strip", preview, {
    className: "logoSlider",
  });
  return (
    <section className="gientSec" style={sizes}>
      <div className="container-fluid">
        <div className="row">
          {(!eyebrow.omit || !heading.omit) && (
            <div className="col-12">
              <h2 className="text-center">
                {!eyebrow.omit && <span {...eyebrow.props}>{section.eyebrow}</span>}
                {!heading.omit && (
                  <>
                    {" "}
                    <data
                      value=""
                      {...heading.props}
                      className={cx("jp-h-text", heading.props.className)}
                    >
                      {section.heading}
                    </data>
                  </>
                )}
              </h2>
            </div>
          )}
          {!strip.omit && (
            <div className="col-sm-12">
              <div {...strip.props}>
                <Marquee
                  className="giendTopLogos jp-logo-strip"
                  label={section.eyebrow}
                  secondsPerItem={slider?.secondsPerLogo}
                  mobileSecondsPerItem={slider?.mobileSecondsPerLogo}
                >
                  {logos.map((logo) => (
                    <Img
                      key={logo.id}
                      image={logo.image}
                      alt={logo.name ?? ""}
                      size
                      style={
                        {
                          "--logo-w": logo.image.width,
                          "--logo-h": logo.image.height,
                        } as CSSProperties
                      }
                      className="attachment-post-thumbnail size-post-thumbnail wp-post-image"
                    />
                  ))}
                </Marquee>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
