import type { SectionOf } from "@jp/schemas";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";

/** Intro text + three service pillars (.banBotSec). */
export function IntroPillars({ section }: { section: SectionOf<"introPillars"> }) {
  return (
    <section className="banBotSec">
      <div className="container">
        <div className="row">
          <div className="col-12 text-center">
            <h2>
              {section.heading} <span>{section.subheading}</span>
            </h2>
          </div>
        </div>
        <div className="row">
          {section.pillars.map((pillar) => (
            <div key={pillar.boxClass} className="col-sm-4">
              <div className={cx("banBotbox", pillar.boxClass)}>
                <i>
                  <Img image={pillar.icon} alt="*" size={{ width: 46, height: 46 }} />
                </i>
                <i className="hoverIcon">
                  <Img image={pillar.hoverIcon} alt="*" size={{ width: 46, height: 46 }} />
                </i>
                <h4>
                  <Lines text={pillar.title} />
                </h4>
                <p>{pillar.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
