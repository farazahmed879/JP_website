/**
 * jQuery slideDown / slideUp / slideToggle on a single element (height + vertical padding),
 * without wrapper elements, so the theme's CSS keeps matching. Respects reduced motion.
 */

/** jQuery's default "swing" easing (sinusoidal in-out). */
const SWING = "cubic-bezier(0.37, 0, 0.63, 1)";
const running = new WeakMap<HTMLElement, { anim: Animation; open: boolean }>();

export function isHidden(el: HTMLElement) {
  return getComputedStyle(el).display === "none";
}

export function slide(el: HTMLElement, open: boolean, duration = 400) {
  const current = running.get(el);
  // Already in (or heading to) the requested state: nothing to do, like jQuery.
  if (current ? current.open === open : isHidden(el) === !open) return;
  current?.anim.cancel();

  el.style.display = "block";
  const cs = getComputedStyle(el);
  const padTop = parseFloat(cs.paddingTop);
  const padBottom = parseFloat(cs.paddingBottom);
  // scrollHeight includes padding; `height` does too only with border-box (Bootstrap's default).
  const height =
    cs.boxSizing === "border-box" ? el.scrollHeight : el.scrollHeight - padTop - padBottom;
  const full = {
    height: `${height}px`,
    paddingTop: `${padTop}px`,
    paddingBottom: `${padBottom}px`,
  };
  const zero = { height: "0px", paddingTop: "0px", paddingBottom: "0px" };

  const prevOverflow = el.style.overflow;
  el.style.overflow = "hidden";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anim = el.animate(open ? [zero, full] : [full, zero], {
    duration: reduce ? 0 : duration,
    easing: SWING,
  });
  running.set(el, { anim, open });
  anim.onfinish = () => {
    el.style.overflow = prevOverflow;
    // Like jQuery, leave an inline display so the state wins over CSS defaults.
    el.style.display = open ? "block" : "none";
    running.delete(el);
  };
}

export function slideToggle(el: HTMLElement, duration = 400) {
  const current = running.get(el);
  slide(el, current ? !current.open : isHidden(el), duration);
}
