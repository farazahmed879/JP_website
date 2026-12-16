import type { SectionOf } from "@jp/schemas";
import { Img } from "@/components/ui/Img";
import { Marquee } from "@/components/ui/Marquee";
import { getClientLogos } from "@/content";

/** "Trusted By Our Prestigious Clients" logo strip (.gientSec). */
export async function ClientLogos({ section }: { section: SectionOf<"clientLogos"> }) {
  const logos = await getClientLogos();
  return (
    <section className="gientSec">
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <h2 className="text-center">
              <span>{section.eyebrow}</span> {section.heading}
            </h2>
          </div>
          <div className="col-sm-12">
            <div className="logoSlider">
              <Marquee className="giendTopLogos" label={section.eyebrow}>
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
