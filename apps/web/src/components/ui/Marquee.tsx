import { Children, isValidElement, type ReactNode } from "react";
import { MarqueeTrack } from "./MarqueeTrack";

type MarqueeProps = {
  className: string;
  /** Seconds each item takes to scroll by on desktop (Slick used `speed: 8000` per slide). */
  secondsPerItem?: number;
  /** Seconds per item on phones (767px and below): faster, since fewer logos fit on screen. */
  mobileSecondsPerItem?: number;
  /** Scroll left-to-right (Slick `rtl: true`). */
  reverse?: boolean;
  /** Slick centerMode padding on the list (default centerPadding was "50px"). */
  listPadding?: string;
  label?: string;
  children: ReactNode;
};

/**
 * Continuous logo strip (replaces Slick with autoplaySpeed: 0 and linear easing). Items are
 * rendered twice so the loop is seamless; MarqueeTrack moves it and lets visitors stop it with a
 * click and drag it by hand. Same structure Slick produced (list > track > .slick-slide > item)
 * so the theme CSS applies.
 */
export function Marquee({
  className,
  secondsPerItem = 5,
  mobileSecondsPerItem = 3,
  reverse = false,
  listPadding = "0px 50px",
  label,
  children,
}: MarqueeProps) {
  const items = Children.toArray(children).filter(isValidElement);

  const copy = (prefix: string, hidden: boolean) =>
    items.map((item, i) => (
      <div
        key={`${prefix}${i}`}
        className="slick-slide"
        aria-hidden={hidden || undefined}
        inert={hidden || undefined}
      >
        {item}
      </div>
    ));

  return (
    <MarqueeTrack
      count={items.length}
      secondsPerItem={secondsPerItem}
      mobileSecondsPerItem={mobileSecondsPerItem}
      reverse={reverse}
      label={label}
      className={className}
      listPadding={listPadding}
    >
      {copy("a", false)}
      {copy("b", true)}
    </MarqueeTrack>
  );
}
