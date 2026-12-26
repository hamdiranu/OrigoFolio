import { useEffect, useRef } from "react";

/** Scrolled less than this still counts as "the top of the page". */
const TOP_OF_PAGE = 80;
/** A cursor this close to the top edge brings the bar back. */
const REVEAL_ZONE = 56;
/** Once the bar is out, how far below it the cursor may stray. */
const KEEP_MARGIN = 24;

/**
 * Slides the navbar away once the page is scrolled, and brings it back at the
 * top of the page, when the cursor nears the top edge, or when the keyboard
 * focuses something inside it.
 *
 * The ref goes on the bar's fixed wrapper; index.css does the sliding from its
 * `data-hidden`. The attribute is written directly, not through React state,
 * because scroll and pointer events are far too frequent to re-render on.
 */
export function useAutoHideNav<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const wrapper = ref.current;
    const bar = wrapper?.firstElementChild as HTMLElement | null | undefined;
    if (!wrapper || !bar) return;

    let hidden = false;
    let cursorNear = false;
    let keyboardInside = false;

    const update = () => {
      const next =
        window.scrollY > TOP_OF_PAGE && !cursorNear && !keyboardInside;
      if (next === hidden) return;
      hidden = next;
      wrapper.dataset.hidden = String(hidden);
    };

    const onPointerMove = (event: PointerEvent) => {
      // a finger dragging past the top edge is a scroll, not a hover
      if (event.pointerType === "touch") return;
      // offsetTop/offsetHeight ignore the slide, so this is the resting edge
      const zone = hidden
        ? REVEAL_ZONE
        : bar.offsetTop + bar.offsetHeight + KEEP_MARGIN;
      cursorNear = event.clientY <= zone;
      update();
    };

    const onPointerLeave = () => {
      cursorNear = false;
      update();
    };

    // :focus-visible, so clicking a link with the mouse doesn't pin the bar
    const onFocusIn = (event: FocusEvent) => {
      keyboardInside = (event.target as Element).matches(":focus-visible");
      update();
    };

    const onFocusOut = () => {
      keyboardInside = false;
      update();
    };

    const root = document.documentElement;
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave);
    wrapper.addEventListener("focusin", onFocusIn);
    wrapper.addEventListener("focusout", onFocusOut);
    update();

    return () => {
      delete wrapper.dataset.hidden;
      window.removeEventListener("scroll", update);
      window.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      wrapper.removeEventListener("focusin", onFocusIn);
      wrapper.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return ref;
}
