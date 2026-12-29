import type { SectionOf } from "@jp/schemas";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { inspectable, resolveBackgroundImageFraming } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

const POPUP_CLASS = { general: "generalFormBtn", partner: "defaultBtn partnerFormBtn" } as const;

/** Full-width image band with an optional text box (.focusedSec). */
export function FocusBanner({
  section,
  preview = false,
}: {
  section: SectionOf<"focusBanner">;
  preview?: boolean;
}) {
  const hasInfo = section.heading || section.text || section.button;
  const card = inspectable(section.componentStyles, "card", "Info Box", preview, {
    className: "focusedInfo",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: section.button ? POPUP_CLASS[section.button.popup] : undefined,
  });
  return (
    <section
      className={cx("focusedSec", section.variant)}
      style={{
        backgroundImage: `url(${section.background})`,
        height: section.sectionHeight,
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
        <div
          className="row align-items-center"
          style={section.rowHeight ? { height: section.rowHeight } : undefined}
        >
          <div className="col-sm-6">
            {hasInfo && !card.omit && (
              <div {...card.props}>
                {section.heading && !heading.omit && <h2 {...heading.props}>{section.heading}</h2>}
                {section.text && !text.omit && (
                  <p {...text.props}>
                    <Lines text={section.text} />
                  </p>
                )}
                {section.button && !button.omit && (
                  <a
                    href="#"
                    {...button.props}
                    data-form-category={
                      section.button.popup === "partner" ? "partnership" : "strategy_call"
                    }
                    data-form-slot={
                      section.button.popup === "partner" ? "become-partner" : "strategy-call"
                    }
                  >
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
