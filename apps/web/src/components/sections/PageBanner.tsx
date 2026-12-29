import type { SectionOf } from "@jp/schemas";
import { preload } from "react-dom";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { Breadcrumb } from "./Breadcrumb";
import { inspectable, resolveBackgroundImageFraming } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

/** Inner-page banner with breadcrumb (.servBanner). */
export function PageBanner({
  section,
  path,
  preview = false,
}: {
  section: SectionOf<"pageBanner">;
  path: string;
  preview?: boolean;
}) {
  const crumb = section.breadcrumb;
  // The banner image is the page's largest paint; start loading it before the CSS is parsed.
  preload(section.background, { as: "image", fetchPriority: "high" });
  const breadcrumb = inspectable(section.componentStyles, "breadcrumb", "Breadcrumb", preview, {
    className: cx("breadCrum", crumb.dark && "black", crumb.className),
  });
  const title = inspectable(section.componentStyles, "title", "Banner Title", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const text = inspectable(section.componentStyles, "text", "Banner Copy", preview);
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "generalFormBtn",
  });
  return (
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
      <div className="container">
        <div className={cx("row", section.alignCenter && "align-items-center")}>
          {!breadcrumb.omit && (
            <div className="col-sm-12">
              <div {...breadcrumb.props}>
                <Breadcrumb
                  dark={crumb.dark}
                  items={[{ label: crumb.label, bold: crumb.bold, href: path }]}
                />
              </div>
            </div>
          )}
          <div className={section.column}>
            <div className="servBanInfo">
              {((section.eyebrow && !eyebrow.omit) || !title.omit) && (
                <h3>
                  {section.eyebrow && !eyebrow.omit && (
                    <>
                      <span {...eyebrow.props}>{section.eyebrow}</span>{" "}
                    </>
                  )}
                  {!title.omit && (
                    <data
                      value=""
                      {...title.props}
                      className={cx("jp-h-text", title.props.className)}
                    >
                      <Lines text={section.title} />
                    </data>
                  )}
                </h3>
              )}
              {section.text && !text.omit && (
                <p {...text.props}>
                  <Lines text={section.text} />
                </p>
              )}
              {section.buttonLabel && !button.omit && (
                <div className="banBtn">
                  <a
                    href="#"
                    {...button.props}
                    data-form-category="project_pitch"
                    data-form-name="Service Page (Cover - Let's build future together)"
                  >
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
