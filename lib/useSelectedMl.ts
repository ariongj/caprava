"use client";

import { useEffect, useState } from "react";

// The size picked in the buy box, for the parts of the product page outside it.
export function useSelectedMl(initial = 75): number {
  const [ml, setMl] = useState(initial);
  useEffect(() => {
    const target = document.getElementById("add-to-cart");
    if (!target) return;
    const read = () => setMl(Number(target.dataset.ml) || initial);
    read();
    const mo = new MutationObserver(read);
    mo.observe(target, { attributes: true, attributeFilter: ["data-ml"] });
    return () => mo.disconnect();
  }, [initial]);
  return ml;
}
