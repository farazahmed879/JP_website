import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import type { CSSProperties } from "react";
import { Img } from "@/components/ui/Img";
import { Marquee } from "@/components/ui/Marquee";
import { getClientLogos } from "@/content";

/**
 * "Trusted By Our Prestigious Clients" logo strip (.gientSec). Every logo is shown at the same
 * height with the same gap on each side (see .jp-logo-strip in additions.css). Speed and logo
 * height come from the section's "Slider & logo size" settings in the admin.
 */
export async function ClientLogos({ section }: { section: SectionOf<"clientLogos"> }) {
  const logos = await getClientLogos();
  const slider = section.slider;
  const sizes = {
    ...backgroundStyle(section.background),
    "--jp-logo-h": `${slider?.logoHeight ?? 48}px`,
    "--jp-logo-h-mobile": `${slider?.mobileLogoHeight ?? 36}px`,
  } as CSSProperties;
  return (
    <section className="gientSec" style={sizes}>
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <h2 className="text-center">
              <span>{section.eyebrow}</span> {section.heading}
            </h2>
          </div>
          <div className="col-sm-12">
            <div className="logoSlider">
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
                    className="attachment-post-thumbnail size-post-thumbnail wp-post-image"
                  />
                ))}
              </Marquee>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
