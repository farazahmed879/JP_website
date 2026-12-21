import type { SectionOf } from "@jp/schemas";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { inspectable, layerOrderStyle } from "./componentStyle";
import { SectionExtraItems } from "./CustomBlock";

/** Intro text + three service pillars (.banBotSec). */
export function IntroPillars({
  section,
  preview = false,
}: {
  section: SectionOf<"introPillars">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-intro-title",
  });
  const bodyCopy = inspectable(section.componentStyles, "subheading", "Body Copy", preview, {
    className: "jp-intro-copy",
  });
  return (
    <section className="banBotSec">
      <div className="container">
        {(!heading.omit || !bodyCopy.omit || (section.extraItems?.length ?? 0) > 0) && (
          <div className="row">
            <div className="col-12 text-center">
              <div className="jp-intro-head jp-flex-col jp-flex-col--center">
                {!heading.omit && (
                  <h2
                    {...heading.props}
                    style={{
                      ...heading.props.style,
                      ...layerOrderStyle(section.layerOrder, "heading", 0),
                    }}
                  >
                    {section.heading}
                  </h2>
                )}
                {!bodyCopy.omit && (
                  <p
                    {...bodyCopy.props}
                    style={{
                      ...bodyCopy.props.style,
                      ...layerOrderStyle(section.layerOrder, "subheading", 1),
                    }}
                  >
                    {section.subheading}
                  </p>
                )}
                <SectionExtraItems
                  items={section.extraItems}
                  componentStyles={section.componentStyles}
                  layerOrder={section.layerOrder}
                  preview={preview}
                />
              </div>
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
