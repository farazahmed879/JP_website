import { Fragment } from "react";
import { Lines } from "./Lines";

type RichProps = {
  text: string;
  /** Element for **emphasis**: the live markup used <b>, <strong> or <span> depending on the block. */
  tag?: "b" | "strong" | "span";
};

/**
 * Minimal inline formatting for content: **x** becomes <b>/<strong>/<span>, "\n" becomes <br>.
 * Anything else is plain text: content is never rendered as HTML.
 */
export function Rich({ text, tag: Tag = "b" }: RichProps) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/gs).map((part, i) => (
        <Fragment key={i}>
          {i % 2 ? (
            <Tag>
              <Lines text={part} />
            </Tag>
          ) : (
            <Lines text={part} />
          )}
        </Fragment>
      ))}
    </>
  );
}
