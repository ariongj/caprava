"use client";

import { sizes } from "@/lib/config";
import { getProduct } from "@/lib/products";
import { useSelectedMl } from "@/lib/useSelectedMl";
import { Bottle } from "./Bottle";

// The product picture follows the chosen size.
export function PdpBottle({ slug }: { slug: string }) {
  const ml = useSelectedMl();
  const product = getProduct(slug);
  if (!product) return null;
  return (
    <>
      {sizes.map((s) => (
        <span key={s.ml} className={`pdp-size${s.ml === ml ? " is-shown" : ""}`} aria-hidden={s.ml !== ml}>
          <Bottle product={product} ml={s.ml} className={`pdp-bottle${s.ml === ml ? " shine-auto" : ""}`} eager sizes="(max-width: 860px) 70vw, 34vw" />
        </span>
      ))}
    </>
  );
}
