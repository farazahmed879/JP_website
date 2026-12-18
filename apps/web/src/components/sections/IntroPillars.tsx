import type { SectionOf } from "@jp/schemas";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";

/** Intro text + three service pillars (.banBotSec). */
export function IntroPillars({
  section,
  preview = false,
}: {
  section: SectionOf<"introPillars">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Section Heading", preview);
  const subheading = inspectable(section.componentStyles, "subheading", "Subheading", preview);
  return (
    <section className="banBotSec">
      <div className="container">
        {!heading.omit && (
          <div className="row">
            <div className="col-12 text-center">
              <h2 {...heading.props}>
                {section.heading}{" "}
                {!subheading.omit && <span {...subheading.props}>{section.subheading}</span>}
              </h2>
            </div>
          </div>
        )}
        <div className="row">
          {section.pillars.map((pillar, i) => {
            const card = inspectable(
              section.componentStyles,
              `pillar-${i}`,
              `Pillar ${i + 1} Card`,
              preview,
              { className: cx("banBotbox", pillar.boxClass) },
            );
            if (card.omit) return null;
            const title = inspectable(
              section.componentStyles,
              `pillar-${i}-title`,
              `Pillar ${i + 1} Title`,
              preview,
            );
            const text = inspectable(
              section.componentStyles,
              `pillar-${i}-text`,
              `Pillar ${i + 1} Text`,
              preview,
            );
            return (
              <div key={pillar.boxClass + i} className="col-sm-4">
                <div {...card.props}>
                  <i>
                    <Img image={pillar.icon} alt="*" size={{ width: 46, height: 46 }} />
                  </i>
                  <i className="hoverIcon">
                    <Img image={pillar.hoverIcon} alt="*" size={{ width: 46, height: 46 }} />
                  </i>
                  {!title.omit && (
                    <h4 {...title.props}>
                      <Lines text={pillar.title} />
                    </h4>
                  )}
                  {!text.omit && <p {...text.props}>{pillar.text}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
