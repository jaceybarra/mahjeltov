"use client";

import { useEffect } from "react";

/**
 * One observer for the whole page: elements with .reveal fade up, and any
 * container with [data-reveal] gets .is-visible so its gold lines draw in.
 * Without JavaScript (or with reduced motion) everything is simply shown.
 */
export function RevealObserver() {
  useEffect(() => {
    document.documentElement.classList.add("js");
    const els = document.querySelectorAll<HTMLElement>(".reveal, [data-reveal]");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    const observe = () =>
      document.querySelectorAll<HTMLElement>(".reveal:not(.is-visible), [data-reveal]:not(.is-visible)").forEach((el) => io.observe(el));
    observe();
    // pick up content added after navigation
    const mo = new MutationObserver(observe);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
