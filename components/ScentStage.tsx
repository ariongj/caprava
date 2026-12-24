"use client";

import { useEffect, useRef, useState } from "react";
import { burstFrom, tintPage } from "@/lib/burst";
import { getProduct, noteImage, notes, type NoteKey, type Tier } from "@/lib/products";
import { Bottle } from "./Bottle";
import { useI18n } from "./I18nProvider";

const TIERS: Tier[] = ["top", "middle", "base"];
// Where each ingredient hangs around the bottle (centre, in % of the stage)
// and how large it is. What you smell first hangs highest.
const SPOTS: Record<Tier, [x: number, y: number, size: number][]> = {
  top: [[25, 17, 1.05], [76, 15, 1], [91, 32, 0.78]],
  middle: [[10, 45, 0.95], [89, 60, 1], [28, 50, 0.86]],
  base: [[21, 81, 1.05], [76, 83, 1.02], [6, 76, 0.8], [93, 87, 0.8]],
};

// A bottle with its real ingredients hanging in the air around it. They fly
// out of the bottle when it comes into view and when the fragrance changes.
export function ScentStage({ slugs }: { slugs: string[] }) {
  const { locale, t } = useI18n();
  const [slug, setSlug] = useState(slugs[0]);
  const [tier, setTier] = useState<Tier | null>(null);
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const bottle = useRef<HTMLDivElement>(null);
  const product = getProduct(slug)!;

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        el.classList.toggle("is-away", !e.isIntersecting);
        if (e.intersectionRatio > 0.3) setSeen(true);
      },
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Each fragrance colours the page and arrives with a burst.
  useEffect(() => {
    if (!seen) return;
    const color = getProduct(slug)!.hex.glow;
    tintPage(color);
    burstFrom(bottle.current, color, 0.6);
  }, [seen, slug]);

  const pick = (next: string) => {
    setTier(null);
    setSlug(next);
  };

  return (
    <div className="scent" data-scene style={{ "--glow": product.hex.glow, "--accent": product.hex.accent } as React.CSSProperties}>
      <div ref={stage} className={`scent-scene${seen ? " is-seen" : ""}${tier ? " has-focus" : ""}`}>
        <div ref={bottle} key={`b-${slug}`} className="scent-bottle">
          <Bottle product={product} sizes="(max-width: 760px) 44vw, 300px" />
        </div>
        <ul key={slug} className="scent-items">
          {TIERS.flatMap((k) =>
            product.notes[k].map((key: NoteKey, i) => {
              const [x, y, size] = SPOTS[k][i];
              const order = TIERS.indexOf(k) * 3 + i;
              return (
                <li key={key} className={`scent-item${tier === k ? " is-on" : ""}`} style={{ "--x": x, "--y": y, "--size": size, "--order": order } as React.CSSProperties}>
                  <span className="scent-drift">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={noteImage(key, 480)} srcSet={`${noteImage(key, 240)} 240w, ${noteImage(key, 480)} 480w`} sizes="(max-width: 760px) 27vw, 210px" alt="" width={480} height={480} loading="lazy" decoding="async" />
                    <span className="scent-label">
                      {notes[key].name[locale]}
                      <em>{notes[key].trait[locale]}</em>
                    </span>
                  </span>
                </li>
              );
            }),
          )}
        </ul>
      </div>

      {slugs.length > 1 && (
        <div className="scent-pick" role="group" aria-label={t.home.pickColour}>
          {slugs.map((s) => {
            const p = getProduct(s)!;
            return (
              <button key={s} type="button" className={`scent-swatch${s === slug ? " is-on" : ""}`} aria-pressed={s === slug} onClick={() => pick(s)} style={{ "--glow": p.hex.glow } as React.CSSProperties}>
                <span aria-hidden="true" />
                {p.name[locale]}
              </button>
            );
          })}
        </div>
      )}

      <div className="scent-tiers">
        {TIERS.map((k, i) => (
          <button
            key={k}
            type="button"
            className={`scent-tier${tier === k ? " is-on" : ""}`}
            aria-pressed={tier === k}
            onClick={() => setTier(tier === k ? null : k)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setTier(k)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setTier(null)}
          >
            <span className="scent-step">{i + 1}</span>
            <span>
              <strong>{t.dna[k].title}</strong>
              <span className="scent-when">{t.dna[k].subtitle}</span>
              <span className="scent-names">{product.notes[k].map((n) => notes[n].name[locale]).join(", ")}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
