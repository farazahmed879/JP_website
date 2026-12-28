import type { SectionOf } from "@jp/schemas";
import { preload } from "react-dom";
import { cx } from "@/lib/cx";
import { Breadcrumb } from "./Breadcrumb";
import { inspectable, resolveBackgroundImageFraming } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

/** Product page breadcrumb strip + banner (.whiteBreadCrum + .servBanner). */
export function ProductBanner({
  section,
  path,
  preview = false,
}: {
  section: SectionOf<"productBanner">;
  path: string;
  preview?: boolean;
}) {
  // The banner image is the page's largest paint; start loading it before the CSS is parsed.
  preload(section.background, { as: "image", fetchPriority: "high" });
  const last = section.crumbs.length - 1;
  const breadcrumb = inspectable(section.componentStyles, "breadcrumb", "Breadcrumb", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const title = inspectable(section.componentStyles, "title", "Banner Title", preview);
  const byline = inspectable(section.componentStyles, "byline", "Byline", preview);
  return (
    <>
      {!breadcrumb.omit && (
        <section className="whiteBreadCrum">
          <div className="container">
            <div className="row">
              <div className="col-sm-12">
                <div {...breadcrumb.props}>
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
          </div>
        </section>
      )}
      <section
        className={cx("servBanner", section.variant)}
        style={{
          backgroundImage: `url(${section.background})`,
          ...resolveBackgroundImageFraming(section.componentStyles, "__section__"),
        }}
      >
        <ImageOverlay
          componentStyles={section.componentStyles}
          objectId="background-overlay"
          label="Background Overlay"
          preview={preview}
        />
        <div className="container-fluid">
          <div className="row align-items-center">
            <div className={cx("bannerInfo", section.infoClass)}>
              {section.logo && (
                <InspectableImg
                  image={section.logo}
                  alt=""
                  eager
                  componentStyles={section.componentStyles}
                  objectId="logo"
                  label="Product Logo"
                  preview={preview}
                />
              )}
              {!eyebrow.omit && <h6 {...eyebrow.props}>{section.eyebrow}</h6>}
              {section.title && !title.omit && <h4 {...title.props}>{section.title}</h4>}
              {!byline.omit && (
                <p {...byline.props}>
                  By <i>{section.byline}</i>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
