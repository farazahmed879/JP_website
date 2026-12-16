import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";

type MarqueeProps = {
  className: string;
  /** Seconds each item takes to scroll by (Slick used `speed: 8000` per slide). */
  secondsPerItem?: number;
  /** Scroll left-to-right (Slick `rtl: true`). */
  reverse?: boolean;
  label?: string;
  children: ReactNode;
};

/**
 * Continuous logo strip with zero JavaScript (replaces Slick with autoplaySpeed: 0 and linear
 * easing). Items are rendered twice and the track slides by 50%, so the loop is seamless.
 * Keeps Slick's class names so the ported theme CSS applies. Pauses for reduced-motion users.
 */
export function Marquee({
  className,
  secondsPerItem = 8,
  reverse = false,
  label,
  children,
}: MarqueeProps) {
  const items = Children.toArray(children).filter(isValidElement);
  const style = { "--marquee-duration": `${items.length * secondsPerItem}s` } as CSSProperties;

  const copy = (prefix: string, hidden: boolean) =>
    items.map((item, i) => (
      <div
        key={`${prefix}${i}`}
        className="slick-slide"
        aria-hidden={hidden || undefined}
        inert={hidden || undefined}
      >
        <div>{item}</div>
      </div>
    ));

  return (
    <div className={`${className} slick-initialized slick-slider`} role="region" aria-label={label}>
      <div className="slick-list">
        <div
          className={`slick-track jp-marquee-track${reverse ? " is-reverse" : ""}`}
          style={style}
        >
          {copy("a", false)}
          {copy("b", true)}
        </div>
      </div>
    </div>
  );
}
