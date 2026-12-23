import type { ImageAsset } from "@jp/schemas";
import { getImageProps } from "next/image";
import type { HTMLAttributes, ImgHTMLAttributes } from "react";
import { isLucideSrc, LucideIconView } from "./LucideIcon";

type ImgProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height"> & {
  image: ImageAsset;
  /**
   * width/height attributes to print. The live markup sometimes had none (the CSS sizes the image),
   * sometimes the intrinsic size, sometimes another size: pass exactly what the original had.
   * true = intrinsic size.
   */
  size?: boolean | { width?: number; height?: number };
  /** Above-the-fold image: load immediately with high priority. */
  eager?: boolean;
};

/**
 * <img> with Next.js image optimisation (AVIF/WebP, 1x/2x srcset, lazy loading) but without the
 * extra inline styles of next/image, so the theme CSS sees exactly the element the live site had.
 * SVGs are served as-is, and Lucide React library icons (`/lucide/*.svg`) render natively as inline
 * vector components with editable outline and background colors.
 */
export function Img({ image, size = false, eager = false, alt, ...rest }: ImgProps) {
  const altText = alt ?? image.alt ?? "";
  const dims = size === true ? { width: image.width, height: image.height } : size || {};

  if (isLucideSrc(image.src)) {
    const {
      className,
      style,
      id,
      title,
      role,
      tabIndex,
      // Omit <img>-only props so React DOM never warns on <span>.
      crossOrigin: _co,
      decoding: _dec,
      fetchPriority: _fp,
      loading: _ld,
      referrerPolicy: _rp,
      sizes: _sz,
      srcSet: _ss,
      useMap: _um,
      onLoad: _ol,
      onError: _oe,
      ...extraAttrs
    } = rest;
    const explicitSize =
      typeof dims.width === "number"
        ? dims.width
        : typeof dims.height === "number"
          ? dims.height
          : undefined;

    return (
      <LucideIconView
        {...(extraAttrs as HTMLAttributes<HTMLSpanElement>)}
        id={id}
        title={title}
        role={role}
        tabIndex={tabIndex}
        src={image.src}
        alt={altText}
        color={image.iconColor}
        bgColor={image.iconBgColor}
        size={explicitSize}
        className={className}
        style={style}
      />
    );
  }

  if (image.src.endsWith(".svg")) {
    // eslint-disable-next-line @next/next/no-img-element -- SVGs need no optimisation
    return <img src={image.src} alt={altText} {...dims} {...rest} />;
  }

  const { props } = getImageProps({
    src: image.src,
    width: image.width,
    height: image.height,
    alt: altText,
    quality: 85,
    loading: eager ? "eager" : "lazy",
    fetchPriority: eager ? "high" : undefined,
  });
  // Drop next/image's own width/height/style; print only what the original markup had.
  // Also drop its `srcSet` ("…w=640 1x, …w=1080 2x"): `width` is the original's own width, so the
  // optimizer can't make a real 2x file (it never enlarges) and serves the original labelled "2x".
  // Screens with a pixel ratio above 1 (125%/150% Windows scaling, Retina, phones) picked it and
  // showed every image without a CSS width at HALF its size. `src` is the optimized 1x file.
  const { width: _w, height: _h, style: _s, srcSet: _srcSet, ...imgProps } = props;
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in imgProps
  return <img {...imgProps} {...dims} {...rest} />;
}
