import type { SectionOf } from "@jp/schemas";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";

/** Client / partner cards with a logo that swaps to white on hover (.clientSec). */
export function ClientGrid({
  section,
  preview = false,
}: {
  section: SectionOf<"clientGrid">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Section Heading", preview);
  return (
    <section className={cx("clientSec", section.variant)}>
      <div className="container">
        {!heading.omit && (
          <div className="row">
            <div className="col-12 text-center">
              <h2 {...heading.props}>{section.heading}</h2>
            </div>
          </div>
        )}
        <div className="row justify-content-center mt-4">
          {section.clients.map((client, i) => {
            const card = inspectable(
              section.componentStyles,
              `client-${i}`,
              `Client ${i + 1} Card`,
              preview,
              { className: "clientBox" },
            );
            if (card.omit) return null;
            const name = inspectable(
              section.componentStyles,
              `client-${i}-name`,
              `Client ${i + 1} Name`,
              preview,
            );
            const text = inspectable(
              section.componentStyles,
              `client-${i}-text`,
              `Client ${i + 1} Copy`,
              preview,
            );
            return (
              <div key={i} className="col-sm-4">
                <div {...card.props}>
                  <picture>
                    <Img image={client.logo} alt="" size={client.size ?? false} />
                    <Img
                      image={client.hoverLogo}
                      alt=""
                      size={client.size ?? false}
                      className="clientHoverImg"
                    />
                  </picture>
                  <div className="clientInfo">
                    {!name.omit && (
                      <h4 {...name.props}>
                        <Lines text={client.name} />
                      </h4>
                    )}
                    {!text.omit && <p {...text.props}>{client.text}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
