import type { SectionOf } from "@jp/schemas";
import { ContactForm } from "@/components/forms/ContactForm";
import { LiveFormCopy } from "@/components/forms/useFormConfig";
import { Lines } from "@/components/ui/Lines";
import { inspectable } from "./componentStyle";

/** Contact Us: intro, headquarters address and the enquiry form (.formSec.contactform). */
export function ContactPageForm({
  section,
  preview = false,
}: {
  section: SectionOf<"contactPageForm">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const text = inspectable(section.componentStyles, "text", "Intro Copy", preview);
  const locationTitle = inspectable(
    section.componentStyles,
    "locationTitle",
    "Location Title",
    preview,
  );
  const address = inspectable(section.componentStyles, "address", "Address", preview);
  const form = inspectable(section.componentStyles, "form", "Contact Form", preview, {
    className: "contactForm",
  });
  return (
    <section className="formSec contactform">
      <div className="container">
        <div className="row">
          <div className="col-sm-5">
            <div className="formInfo">
              {!heading.omit && (
                <h2 {...heading.props}>
                  {preview ? (
                    section.heading
                  ) : (
                    <LiveFormCopy
                      part="heading"
                      fixedFormId="contact-main-cta"
                      fallback={section.heading}
                      multiline
                    />
                  )}{" "}
                </h2>
              )}
              {!text.omit && (
                <p {...text.props}>
                  {preview ? (
                    section.text
                  ) : (
                    <LiveFormCopy
                      part="subheading"
                      fixedFormId="contact-main-cta"
                      fallback={section.text}
                    />
                  )}
                </p>
              )}
              {!locationTitle.omit && <h5 {...locationTitle.props}>{section.locationTitle}</h5>}
              {!address.omit && (
                <h6 {...address.props}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny icon, CSS-sized */}
                  <img src="/assets/images/location.png" alt="" /> <Lines text={section.address} />
                  <span className="deskAdd">{section.addressDesktop}</span>
                  <span className="mobAdd">{section.addressMobile}</span>
                </h6>
              )}
            </div>
          </div>
          <div className="col-sm-7">
            {!form.omit && (
              <div {...form.props}>
                <ContactForm layout="page" submitLabel={section.submitLabel} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
