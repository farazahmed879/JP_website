import type { SectionOf } from "@jp/schemas";
import { Icon } from "@/components/ui/Icon";

/** "Join Our Team" half image section (.halfSec.home); the button opens the career popup. */
export function JoinTeam({ section }: { section: SectionOf<"joinTeam"> }) {
  return (
    <section className="halfSec home">
      <div className="container-fluid">
        <div className="row">
          <div className="col-sm-6">
            <div className="leftContectArea">
              <div>
                <h2 data-aos="fade-right">
                  <span>{section.eyebrow}</span>
                  {section.heading}
                </h2>
                <p data-aos-delay="50" data-aos="fade-right">
                  {section.text}
                </p>
                <p style={{ maxWidth: "inherit" }}>
                  <a className="JoinOurTeamBtn" data-aos-delay="100" data-aos="fade-right" href="#">
                    {section.buttonLabel} <Icon name="chevron-right" />
                  </a>
                </p>
              </div>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="imgArea"></div>
          </div>
        </div>
      </div>
    </section>
  );
}
