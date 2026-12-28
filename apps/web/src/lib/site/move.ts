/** Motion, the animation library, is fetched at the first use and not with the page. */
let asked: Promise<typeof import("./move-lib")> | null = null;
export const moves = () => (asked ??= import("./move-lib"));
/** Calls once, when the element comes near the visible part of the page. Returns the way to stop watching. */
export function whenNear(el: Element, call: () => void, margin: string) {
  const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); call(); } }, { rootMargin: margin });
  o.observe(el);
  return () => o.disconnect();
}
