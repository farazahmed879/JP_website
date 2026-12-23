import { Fragment } from "react";

/**
 * Renders "\n" in content as <br> (how the theme broke headings). Never renders HTML.
 * The theme hides many of those <br>s on phones, so a space goes before each one when the
 * text has none there: otherwise the words on both sides run together ("Servicesfor").
 * A space just before a line break takes no room, so wider screens look the same.
 */
export function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <>
              {/\s$/.test(parts[i - 1]!) || /^\s/.test(part) ? null : " "}
              <br />
            </>
          )}
          {part}
        </Fragment>
      ))}
    </>
  );
}
