import type { SectionOf } from "@jp/schemas";
import Link from "next/link";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";

type Item = SectionOf<"practices">["items"][number];

const ARROW = "/assets/images/slider-right-arrow.svg";
/** Column widths of the 2x2 grid on the live site. */
const GRID_COLS = ["col-sm-7", "col-sm-5", "col-sm-5", "col-sm-7"];

function PracticeCard({ item }: { item: Item }) {
  return (
    <div className="featuredServImg">
      <Img image={item.image} alt="" />
      <div className="contArea">
        <h3>
          <Lines text={item.title} />{" "}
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
    </div>
  );
}

/** "Some Of Our Highlighted Practices" (.blackSec). */
export function Practices({ section }: { section: SectionOf<"practices"> }) {
  const grid = section.items.slice(0, 4);
  const side = section.items.slice(4);
  return (
    <section className="blackSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-6">
            <div className="headArea">
              <h2>{section.heading}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-sm-8">
            <div className="row">
              {grid.map((item, i) => (
                <div key={i} className={GRID_COLS[i]}>
                  <PracticeCard item={item} />
                </div>
              ))}
            </div>
          </div>
          <div className="col-sm-4">
            {side.map((item, i) => (
              <PracticeCard key={i} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
