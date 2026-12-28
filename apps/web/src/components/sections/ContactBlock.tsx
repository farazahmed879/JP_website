import type { SectionOf } from "@jp/schemas";
import { ContactForm } from "@/components/forms/ContactForm";
import { Lines } from "@/components/ui/Lines";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

/** "Partner With Us For Your Next Big Move" + contact form (.buildTogetherSec). */
export function ContactBlock({
  section,
  preview = false,
}: {
  section: SectionOf<"contactBlock">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const form = inspectable(section.componentStyles, "form", "Contact Form", preview, {
    className: "botForm",
  });
  return (
    <section className="buildTogetherSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-4">
            <div className="buildTogetherInfo">
              {!heading.omit && (
                <h3 {...heading.props}>
                  <Lines text={section.heading} />
                </h3>
              )}
              {!text.omit && <p {...text.props}>{section.text}</p>}
              <span className="jp-img-ovwrap jp-img-ovwrap--inline">
                <InspectableImg
                  image={section.image}
                  alt=""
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
          <div className="col-sm-8">
            {!form.omit && (
              <div {...form.props}>
                <ContactForm layout="block" submitLabel={section.submitLabel} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
