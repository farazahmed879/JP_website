import type { ComponentStylesMap, SectionOf } from "@jp/schemas";
import Link from "next/link";
import { Lines } from "@/components/ui/Lines";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

type Item = SectionOf<"practices">["items"][number];

const ARROW = "/assets/images/slider-right-arrow.svg";
/** Column widths of the 2x2 grid on the live site. */
const GRID_COLS = ["col-sm-7", "col-sm-5", "col-sm-5", "col-sm-7"];

function PracticeCard({
  item,
  index,
  componentStyles,
  preview,
}: {
  item: Item;
  index: number;
  componentStyles: ComponentStylesMap | undefined;
  preview: boolean;
}) {
  const card = inspectable(
    componentStyles,
    `item-${index}`,
    `Practice ${index + 1} Card`,
    preview,
    {
      className: "featuredServImg",
    },
  );
  if (card.omit) return null;
  const title = inspectable(
    componentStyles,
    `item-${index}-title`,
    `Practice ${index + 1} Title`,
    preview,
  );
  // On phones the last word keeps room for the arrow in the corner (site/additions.css).
  const lastWord = item.title.search(/\S+\s*$/);
  return (
    <div {...card.props}>
      <InspectableImg
        image={item.image}
        alt=""
        componentStyles={componentStyles}
        objectId={`item-${index}-image`}
        label={`Practice ${index + 1} Image`}
        preview={preview}
      />
      <ImageOverlay
        componentStyles={componentStyles}
        objectId={`item-${index}-overlay`}
        label={`Practice ${index + 1} Overlay`}
        preview={preview}
      />
      {!title.omit && (
        <div className="contArea">
          <h3 {...title.props}>
            <Lines text={item.title.slice(0, lastWord)} />
            <span className="jp-practice-end">{item.title.slice(lastWord)}</span>{" "}
            {item.href ? (
              <Link href={item.href} aria-label={item.linkLabel}>
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative svg */}
                <img src={ARROW} width={20} height={20} alt="*" />
              </Link>
            ) : (
              // Placeholder link hidden on the live site (practice pages not built yet).
              <a href="#" className="d-none" tabIndex={-1} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative svg */}
                <img src={ARROW} alt="" />
              </a>
            )}
          </h3>
        </div>
      )}
    </div>
  );
}

/** "Some of Our Highlighted Practices" (.blackSec). */
export function Practices({
  section,
  preview = false,
}: {
  section: SectionOf<"practices">;
  preview?: boolean;
}) {
  const grid = section.items.slice(0, 4);
  const side = section.items.slice(4);
  const heading = inspectable(section.componentStyles, "heading", "Section Heading", preview);
  return (
    <section className="blackSec">
      <div className="container">
        {!heading.omit && (
          <div className="row">
            <div className="col-sm-6">
              <div className="headArea">
                <h2 {...heading.props}>{section.heading}</h2>
              </div>
            </div>
          </div>
        )}
        <div className="row">
          <div className="col-sm-8">
            <div className="row">
              {grid.map((item, i) => (
                <div key={i} className={GRID_COLS[i]}>
                  <PracticeCard
                    item={item}
                    index={i}
                    componentStyles={section.componentStyles}
                    preview={preview}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="col-sm-4">
            {side.map((item, i) => (
              <PracticeCard
                key={i}
                item={item}
                index={i + 4}
                componentStyles={section.componentStyles}
                preview={preview}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
