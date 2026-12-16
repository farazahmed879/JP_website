import type { ImageAsset } from "@jp/schemas";
import { getImageProps } from "next/image";
import type { ImgHTMLAttributes } from "react";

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
 * SVGs are served as-is.
 */
export function Img({ image, size = false, eager = false, alt, ...rest }: ImgProps) {
  const altText = alt ?? image.alt ?? "";
  const dims = size === true ? { width: image.width, height: image.height } : size || {};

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
  const { width: _w, height: _h, style: _s, ...imgProps } = props;
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in imgProps
  return <img {...imgProps} {...dims} {...rest} />;
}
