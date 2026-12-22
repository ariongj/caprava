"use client";

import { useEffect } from "react";
import { burstFrom } from "@/lib/burst";
import { sizes } from "@/lib/config";
import { getProduct, splashImage } from "@/lib/products";
import { useSelectedMl } from "@/lib/useSelectedMl";
import { Bottle } from "./Bottle";

// The product picture follows the chosen size.
export function PdpBottle({ slug }: { slug: string }) {
  const ml = useSelectedMl();
  const product = getProduct(slug);
  const color = product?.hex.glow;
  // The splash on the page arrives with a real one.
  useEffect(() => {
    if (!color) return;
    const timer = window.setTimeout(() => burstFrom(document.querySelector(".pdp-size.is-shown"), color, 0.8), 350);
    return () => clearTimeout(timer);
  }, [color]);
  if (!product) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={slug} className="pdp-splash" src={splashImage(slug, 1600)} srcSet={`${splashImage(slug, 800)} 800w, ${splashImage(slug, 1600)} 1600w`} sizes="(max-width: 860px) 130vw, 70vw" alt="" width={1600} height={1156} decoding="async" />
      {sizes.map((s) => (
        <span key={s.ml} className={`pdp-size${s.ml === ml ? " is-shown" : ""}`} aria-hidden={s.ml !== ml}>
          <Bottle product={product} ml={s.ml} className={`pdp-bottle${s.ml === ml ? " shine-auto" : ""}`} eager sizes="(max-width: 860px) 70vw, 34vw" />
        </span>
      ))}
    </>
  );
}
