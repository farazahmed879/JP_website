import type { SectionOf } from "@jp/schemas";
import { preload } from "react-dom";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { Breadcrumb } from "./Breadcrumb";

/** Inner-page banner with breadcrumb (.servBanner). */
export function PageBanner({ section, path }: { section: SectionOf<"pageBanner">; path: string }) {
  const crumb = section.breadcrumb;
  // The banner image is the page's largest paint; start loading it before the CSS is parsed.
  preload(section.background, { as: "image", fetchPriority: "high" });
  return (
    <section
      className={cx("servBanner", section.variant)}
      style={{ backgroundImage: `url(${section.background})` }}
    >
      <div className="container">
        <div className={cx("row", section.alignCenter && "align-items-center")}>
          <div className="col-sm-12">
            <div className={cx("breadCrum", crumb.dark && "black", crumb.className)}>
              <Breadcrumb
                dark={crumb.dark}
                items={[{ label: crumb.label, bold: crumb.bold, href: path }]}
              />
            </div>
          </div>
          <div className={section.column}>
            <div className="servBanInfo">
              <h3>
                {section.eyebrow && (
                  <>
                    <span>{section.eyebrow}</span>{" "}
                  </>
                )}
                <Lines text={section.title} />
              </h3>
              {section.text && (
                <p>
                  <Lines text={section.text} />
                </p>
              )}
              {section.buttonLabel && (
                <div className="banBtn">
                  <a href="#" className="generalFormBtn">
                    {section.buttonLabel}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
