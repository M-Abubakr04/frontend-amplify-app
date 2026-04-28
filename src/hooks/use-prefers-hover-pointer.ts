"use client";

import { useEffect, useState } from "react";

/**
 * True when the primary input supports hover (e.g. mouse). False for most phones/tablets
 * where tooltips that only listen to hover will not open on tap.
 */
export function usePrefersHoverPointer() {
  const [matches, setMatches] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return matches;
}
