import type { SectionOf } from "@jp/schemas";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";

const POPUP_CLASS = { general: "generalFormBtn", partner: "defaultBtn partnerFormBtn" } as const;

/** Full-width image band with an optional text box (.focusedSec). */
export function FocusBanner({ section }: { section: SectionOf<"focusBanner"> }) {
  const hasInfo = section.heading || section.text || section.button;
  return (
    <section
      className={cx("focusedSec", section.variant)}
      style={{
        backgroundImage: `url(${section.background})`,
        height: section.sectionHeight,
      }}
    >
      <div className="container">
        <div
          className="row align-items-center"
          style={section.rowHeight ? { height: section.rowHeight } : undefined}
        >
          <div className="col-sm-6">
            {hasInfo && (
              <div className="focusedInfo">
                {section.heading && <h2>{section.heading}</h2>}
                {section.text && (
                  <p>
                    <Lines text={section.text} />
                  </p>
                )}
                {section.button && (
                  <a className={POPUP_CLASS[section.button.popup]} href="#">
                    {section.button.label}
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="col-sm-6"></div>
        </div>
      </div>
    </section>
  );
}
