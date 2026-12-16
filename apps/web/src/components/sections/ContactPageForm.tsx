import type { SectionOf } from "@jp/schemas";
import { ContactForm } from "@/components/forms/ContactForm";
import { Lines } from "@/components/ui/Lines";

/** Contact Us: intro, headquarters address and the enquiry form (.formSec.contactform). */
export function ContactPageForm({ section }: { section: SectionOf<"contactPageForm"> }) {
  return (
    <section className="formSec contactform">
      <div className="container">
        <div className="row">
          <div className="col-sm-5">
            <div className="formInfo">
              <h2>{section.heading} </h2>
              <p>{section.text}</p>
              <h5>{section.locationTitle}</h5>
              <h6>
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny icon, CSS-sized */}
                <img src="/assets/images/location.png" alt="" /> <Lines text={section.address} />
                <span className="deskAdd">{section.addressDesktop}</span>
                <span className="mobAdd">{section.addressMobile}</span>
              </h6>
            </div>
          </div>
          <div className="col-sm-7">
            <div className="contactForm">
              <ContactForm layout="page" submitLabel={section.submitLabel} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
