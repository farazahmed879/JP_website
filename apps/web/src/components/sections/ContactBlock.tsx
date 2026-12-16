import type { SectionOf } from "@jp/schemas";
import { ContactForm } from "@/components/forms/ContactForm";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";

/** "Partner With Us For Your Next Big Move" + contact form (.buildTogetherSec). */
export function ContactBlock({ section }: { section: SectionOf<"contactBlock"> }) {
  return (
    <section className="buildTogetherSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-4">
            <div className="buildTogetherInfo">
              <h3>
                <Lines text={section.heading} />
              </h3>
              <p>{section.text}</p>
              <Img image={section.image} alt="" />
            </div>
          </div>
          <div className="col-sm-8">
            <div className="botForm">
              <ContactForm layout="block" submitLabel={section.submitLabel} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
