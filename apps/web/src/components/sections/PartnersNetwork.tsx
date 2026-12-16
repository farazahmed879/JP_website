import type { SectionOf } from "@jp/schemas";
import Link from "next/link";
import { Img } from "@/components/ui/Img";

/**
 * "A Global Network" (.globalNetwordSec). On the live site the animation classes were saved in the
 * content (so it shows without animating), and a stray </p> made browsers add an empty paragraph,
 * which adds spacing: both reproduced.
 */
export function PartnersNetwork({ section }: { section: SectionOf<"partnersNetwork"> }) {
  return (
    <section className="globalNetwordSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-7">
            <div className="globelInfo aos-init aos-animate" data-aos="fade-right">
              <h2>
                <span>{section.eyebrow}</span>
                {section.heading}
              </h2>
              <p>{section.text}</p>
              <p>
                <a className="partnerFormBtn" href="#">
                  {section.partnerButtonLabel}
                </a>{" "}
                <Link href={section.learnMore.href}>{section.learnMore.label}</Link>
              </p>
            </div>
            <p></p>
          </div>
          <div className="col-sm-5 text-right">
            <Img
              image={section.image}
              alt=""
              className="aos-init aos-animate"
              data-aos="fade-left"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
