import type { SectionOf } from "@jp/schemas";
import Link from "next/link";
import { cx } from "@/lib/cx";
import { inspectable, layerOrderStyle } from "./componentStyle";
import { SectionExtraItems } from "./CustomBlock";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

/**
 * "A Global Network" (.globalNetwordSec). On the live site the animation classes were saved in the
 * content (so it shows without animating), and a stray </p> made browsers add an empty paragraph,
 * which adds spacing: both reproduced.
 */
export function PartnersNetwork({
  section,
  preview = false,
}: {
  section: SectionOf<"partnersNetwork">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const partnerButton = inspectable(
    section.componentStyles,
    "partnerButton",
    "Partner Button",
    preview,
    { className: "partnerFormBtn" },
  );
  const learnMore = inspectable(section.componentStyles, "learnMore", "Learn More Link", preview);
  return (
    <section className="globalNetwordSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-7">
            <div className="globelInfo jp-flex-col aos-init aos-animate" data-aos="fade-right">
              {(!eyebrow.omit || !heading.omit) && (
                <h2 style={layerOrderStyle(section.layerOrder, "heading", 0)}>
                  {!eyebrow.omit && <span {...eyebrow.props}>{section.eyebrow}</span>}
                  {!heading.omit && (
                    <data
                      value=""
                      {...heading.props}
                      className={cx("jp-h-text", heading.props.className)}
                    >
                      {section.heading}
                    </data>
                  )}
                </h2>
              )}
              {!text.omit && (
                <p
                  {...text.props}
                  style={{ ...text.props.style, ...layerOrderStyle(section.layerOrder, "text", 1) }}
                >
                  {section.text}
                </p>
              )}
              {(!partnerButton.omit || !learnMore.omit) && (
                <p style={layerOrderStyle(section.layerOrder, "partnerButton", 2)}>
                  {!partnerButton.omit && (
                    <a
                      href="#"
                      {...partnerButton.props}
                      data-form-category="partnership"
                      data-form-name="Home Page (Become a partner)"
                    >
                      {section.partnerButtonLabel}
                    </a>
                  )}{" "}
                  {!learnMore.omit && (
                    <Link href={section.learnMore.href} {...learnMore.props}>
                      {section.learnMore.label}
                    </Link>
                  )}
                </p>
              )}
              <SectionExtraItems
                items={section.extraItems}
                componentStyles={section.componentStyles}
                layerOrder={section.layerOrder}
                preview={preview}
              />
            </div>
            <p></p>
          </div>
          <div className="col-sm-5 text-right">
            <span className="jp-img-ovwrap jp-img-ovwrap--inline">
              <InspectableImg
                image={section.image}
                alt=""
                className="aos-init aos-animate"
                data-aos="fade-left"
                componentStyles={section.componentStyles}
                objectId="image"
                label="Feature Image"
                preview={preview}
              />
              <ImageOverlay
                componentStyles={section.componentStyles}
                objectId="image-overlay"
                label="Feature Image Overlay"
                preview={preview}
              />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
