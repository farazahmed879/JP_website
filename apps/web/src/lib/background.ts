import type { CSSProperties } from "react";

/**
 * Inline style for a picture chosen in the admin to replace a theme background. Without one the
 * theme CSS draws its own picture. (Image sources are validated: no quotes, brackets or spaces.)
 */
export function backgroundStyle(image?: { src: string } | null): CSSProperties | undefined {
  return image?.src ? { backgroundImage: `url("${image.src}")` } : undefined;
}
