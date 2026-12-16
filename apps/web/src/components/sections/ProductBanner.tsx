import type { SectionOf } from "@jp/schemas";
import { preload } from "react-dom";
import { Img } from "@/components/ui/Img";
import { cx } from "@/lib/cx";
import { Breadcrumb } from "./Breadcrumb";

/** Product page breadcrumb strip + banner (.whiteBreadCrum + .servBanner). */
export function ProductBanner({
  section,
  path,
}: {
  section: SectionOf<"productBanner">;
  path: string;
}) {
  // The banner image is the page's largest paint; start loading it before the CSS is parsed.
  preload(section.background, { as: "image", fetchPriority: "high" });
  const last = section.crumbs.length - 1;
  return (
    <>
      <section className="whiteBreadCrum">
        <div className="container">
          <div className="row">
            <div className="col-sm-12">
              <Breadcrumb
                items={section.crumbs.map((label, i) => ({
                  label,
                  href: path,
                  active: i === last,
                }))}
              />
            </div>
          </div>
        </div>
      </section>
      <section
        className={cx("servBanner", section.variant)}
        style={{ backgroundImage: `url(${section.background})` }}
      >
        <div className="container-fluid">
          <div className="row align-items-center">
            <div className={cx("bannerInfo", section.infoClass)}>
              {section.logo && <Img image={section.logo} alt="" eager />}
              <h6>{section.eyebrow}</h6>
              {section.title && <h4>{section.title}</h4>}
              <p>
                By <i>{section.byline}</i>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
