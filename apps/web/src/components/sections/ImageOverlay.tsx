import type { ComponentStylesMap } from "@jp/schemas";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";

/**
 * Editable, per-screen image overlay layer (`OVL`).
 * Sits cleanly above the image (`z-index: 1`, `pointer-events: none`) and beneath overlay text
 * (`z-index: 2`), allowing editors to tune solid/gradient/vignette overlays per device without
 * altering text opacity or legacy theme stylesheets.
 */
export function ImageOverlay({
  componentStyles,
  objectId,
  label,
  preview = false,
  className,
}: {
  componentStyles: ComponentStylesMap | undefined;
  objectId: string;
  label: string;
  preview?: boolean;
  className?: string;
}) {
  const binding = inspectable(componentStyles, objectId, label, preview, {
    className: cx("jp-img-overlay", className),
  });
  if (binding.omit) return null;
  return <div {...binding.props} aria-hidden="true" />;
}
