import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import { Icon } from "@/components/ui/Icon";

/** Dark call-to-action strip (.ctaSec); the button opens the contact popup. */
export function Cta({ section }: { section: SectionOf<"cta"> }) {
  return (
    <section className="ctaSec">
      <div className="container">
        <div className="row align-items-center" style={backgroundStyle(section.background)}>
          <div className="col-sm-9">
            <h4>{section.text}</h4>
          </div>
          <div className="col-sm-3 text-right">
            <a href="#" className="generalFormBtn">
              {section.buttonLabel} <Icon name="chevron-right" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
