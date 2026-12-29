import type { ComponentStylesMap, ImageAsset } from "@jp/schemas";
import type { ImgHTMLAttributes } from "react";
import { Img } from "@/components/ui/Img";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

type InspectableImgProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height"> & {
  image: ImageAsset;
  size?: boolean | { width?: number; height?: number };
  eager?: boolean;
  componentStyles: ComponentStylesMap | undefined;
  objectId: string;
  label: string;
  preview?: boolean;
  /** Optional paired editable Overlay layer (`OVL`) rendered directly over this image. */
  overlay?: { objectId: string; label: string };
};

/**
 * Inspectable wrapper around `<Img>`:
 * - Public SSR (`preview = false`): omits the image completely when hidden; otherwise renders
 *   `<Img>` directly with zero extra DOM wrapper (or wraps tightly with `.jp-img-ovwrap` when an
 *   editable `overlay` layer is attached).
 * - Edit preview (`preview = true`): when hidden, wraps the `<img>` in an inline-block span so the
 *   CSS `"Hidden"` pill badge renders cleanly (since `<img>` is a void element without `::after`).
 */
export function InspectableImg({
  componentStyles,
  objectId,
  label,
  preview = false,
  overlay,
  className,
  style,
  ...imgProps
}: InspectableImgProps) {
  const binding = inspectable(componentStyles, objectId, label, preview, { className, style });
  if (binding.omit) return null;

  if (preview && binding.hidden) {
    const {
      "data-pv-object": pvObject,
      "data-pv-label": pvLabel,
      "data-pv-hidden": pvHidden,
      "data-jp-r": responsiveKey,
      className: resolvedClass,
      style: resolvedStyle,
    } = binding.props;
    return (
      <span
        className="jp-pv-hidden jp-pv-img-hidden"
        data-pv-object={pvObject}
        data-pv-label={pvLabel}
        data-pv-hidden={pvHidden}
        data-jp-r={responsiveKey}
      >
        <Img
          {...imgProps}
          className={cx(resolvedClass?.replace(/\bjp-pv-hidden\b/g, "").trim() || undefined)}
          style={resolvedStyle}
        />
      </span>
    );
  }

  if (overlay) {
    return (
      <span className="jp-img-ovwrap jp-img-ovwrap--inline">
        <Img {...imgProps} {...binding.props} />
        <ImageOverlay
          componentStyles={componentStyles}
          objectId={overlay.objectId}
          label={overlay.label}
          preview={preview}
        />
      </span>
    );
  }

  return <Img {...imgProps} {...binding.props} />;
}
