"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { tintPage } from "@/lib/burst";
import { labelSvg } from "@/lib/label";
import { focusedScent, startScentShow, type Scent } from "@/lib/mist";
import { bottleImage, products } from "@/lib/products";

// The order the bottles appear in as you scroll.
const ORDER = ["noir", "rouge", "violette", "bleu", "vert", "ambre", "rose", "blanc"];

export const scents: Scent[] = ORDER.map((slug) => {
  const p = products.find((x) => x.slug === slug)!;
  return { slug, color: p.hex.glow, image: bottleImage(slug, 75, 440), label: labelSvg(p.name.en, 75) };
});

export function ScentMist() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!canvas.current || !stage.current || !tint.current) return;
    return startScentShow({ canvas: canvas.current, stage: stage.current, tint: tint.current, scents, focus: focusedScent });
  }, []);
  // Pages that open with a fragrance take its colour straight away.
  const pathname = usePathname();
  useEffect(() => {
    const color = document.querySelector<HTMLElement>("[data-page-tint]")?.dataset.pageTint;
    if (color) tintPage(color);
  }, [pathname]);
  return (
    <>
      <div ref={tint} className="scent-tint" aria-hidden="true">
        <span />
        <span />
      </div>
      <canvas ref={canvas} className="scent-mist" aria-hidden="true" />
      <div ref={stage} className="scent-stage" aria-hidden="true" />
    </>
  );
}
