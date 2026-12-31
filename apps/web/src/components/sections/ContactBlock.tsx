import type { SectionOf } from "@jp/schemas";
import { ContactForm } from "@/components/forms/ContactForm";
import { LiveFormCopy } from "@/components/forms/useFormConfig";
import { Lines } from "@/components/ui/Lines";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

/**
 * "Partner With Us For Your Next Big Move" + contact form (.buildTogetherSec).
 * Structured into 2 columns: Left Info Column (Heading, Body Copy, Insignia) + Right Form Column
 * (2-column Fields Grid + flush-left Submit Button).
 */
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
    className: "botForm jp-contact-formwrap",
  });
  return (
    <section className="buildTogetherSec">
      <div className="container">
        <div className="jp-contact-grid" data-pv-group="row">
          <div className="buildTogetherInfo jp-contact-info" data-pv-group="col">
            <div className="jp-contact-copy">
              {!heading.omit && (
                <h3 {...heading.props}>
                  {preview ? (
                    <Lines text={section.heading} />
                  ) : (
                    <LiveFormCopy part="heading" fallback={section.heading} multiline />
                  )}
                </h3>
              )}
              {!text.omit && (
                <p {...text.props}>
                  {preview ? (
                    section.text
                  ) : (
                    <LiveFormCopy part="subheading" fallback={section.text} />
                  )}
                </p>
              )}
            </div>
            <div className="jp-contact-insignia">
              <span className="jp-img-ovwrap jp-img-ovwrap--inline">
                <InspectableImg
                  image={section.image}
                  alt=""
                  componentStyles={section.componentStyles}
                  objectId="image"
                  label="Insignia"
                  preview={preview}
                />
                <ImageOverlay
                  componentStyles={section.componentStyles}
                  objectId="image-overlay"
                  label="Insignia Overlay"
                  preview={preview}
                />
              </span>
            </div>
          </div>
          {!form.omit && (
            <div {...form.props}>
              <ContactForm
                layout="block"
                submitLabel={section.submitLabel}
                componentStyles={section.componentStyles}
                preview={preview}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
