import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import { Icon } from "@/components/ui/Icon";
import { inspectable, resolveBackgroundImageFraming } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

/** Dark call-to-action strip (.ctaSec); the button opens the contact popup. */
export function Cta({
  section,
  preview = false,
}: {
  section: SectionOf<"cta">;
  preview?: boolean;
}) {
  const banner = inspectable(section.componentStyles, "banner", "CTA Strip", preview, {
    className: "row align-items-center",
    style: {
      ...backgroundStyle(section.background),
      ...resolveBackgroundImageFraming(section.componentStyles, "__section__"),
      ...resolveBackgroundImageFraming(section.componentStyles, "banner"),
    },
  });
  if (banner.omit) return null;
  const text = inspectable(section.componentStyles, "text", "CTA Heading", preview);
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "generalFormBtn",
  });
  return (
    <section className="ctaSec">
      <div className="container">
        <div {...banner.props}>
          <ImageOverlay
            componentStyles={section.componentStyles}
            objectId="banner-overlay"
            label="Background Overlay"
            preview={preview}
          />
          <div className="jp-cta-content" data-pv-group="col">
            {!text.omit && (
              <div className="jp-cta-text">
                <h4 {...text.props}>{section.text}</h4>
              </div>
            )}
            {!button.omit && (
              <div className="jp-cta-action">
                <a
                  href="#"
                  {...button.props}
                  data-form-category="project_pitch"
                  data-form-name="Home Page (Tech challenges)"
                >
                  {section.buttonLabel} <Icon name="chevron-right" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
