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
function renderInline(text: string): React.ReactNode {
  // Support __underline__ and *italic* inside normal text segments while preserving \n line breaks.
  const tokens = text.split(/(__.+?__|\*[^*\n]+?\*)/gs);
  return tokens.map((tok, i) => {
    if (tok.startsWith("__") && tok.endsWith("__") && tok.length > 4) {
      return (
        <u key={i}>
          <Lines text={tok.slice(2, -2)} />
        </u>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
      return (
        <em key={i}>
          <Lines text={tok.slice(1, -1)} />
        </em>
      );
    }
    return (
      <Fragment key={i}>
        <Lines text={tok} />
      </Fragment>
    );
  });
}

export function Rich({ text, tag: Tag = "b" }: RichProps) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/gs).map((part, i) => (
        <Fragment key={i}>{i % 2 ? <Tag>{renderInline(part)}</Tag> : renderInline(part)}</Fragment>
      ))}
    </>
  );
}
