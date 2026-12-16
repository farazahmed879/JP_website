import type { SectionOf } from "@jp/schemas";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";

/** Client / partner cards with a logo that swaps to white on hover (.clientSec). */
export function ClientGrid({ section }: { section: SectionOf<"clientGrid"> }) {
  return (
    <section className={cx("clientSec", section.variant)}>
      <div className="container">
        <div className="row">
          <div className="col-12 text-center">
            <h2>{section.heading}</h2>
          </div>
        </div>
        <div className="row justify-content-center mt-4">
          {section.clients.map((client, i) => (
            <div key={i} className="col-sm-4">
              <div className="clientBox">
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
                  <h4>
                    <Lines text={client.name} />
                  </h4>
                  <p>{client.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
