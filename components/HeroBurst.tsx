"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { burstFrom } from "@/lib/burst";
import { sizes } from "@/lib/config";
import { formatPrice, href } from "@/lib/format";
import { products, splashImage } from "@/lib/products";
import { Bottle } from "./Bottle";
import { useI18n } from "./I18nProvider";

const ORDER = ["rouge", "violette", "bleu", "ambre", "noir", "rose", "vert", "blanc"];
const items = ORDER.map((slug) => products.find((p) => p.slug === slug)!);
const EVERY = 5200;
const SPLASH_SIZES = "(max-width: 700px) 170vw, 110vw";
const splashSet = (slug: string) => `${splashImage(slug, 800)} 800w, ${splashImage(slug, 1600)} 1600w`;

// The opening screen: a bottle in the middle of its own splash. Choosing a
// colour sets off a blast and the next fragrance comes out of it.
export function HeroBurst({ children }: { children: React.ReactNode }) {
  const { locale, t } = useI18n();
  const [now, setNow] = useState(0);
  const [before, setBefore] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLElement>(null);
  const bottle = useRef<HTMLDivElement>(null);
  const current = items[now];

  const show = useCallback(
    (i: number, power = 1) => {
      if (i === now) return;
      setBefore(now);
      setNow(i);
      burstFrom(bottle.current, items[i].hex.glow, power);
    },
    [now],
  );

  // Moves on by itself until someone picks a colour. Waits while the hero is
  // out of view or the tab is hidden, and never starts with reduced motion.
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const r = root.current?.getBoundingClientRect();
      if (!document.hidden && r && r.bottom > window.innerHeight * 0.6) show((now + 1) % items.length, 0.8);
    }, EVERY);
    return () => clearInterval(timer);
  }, [auto, now, show]);

  // The layer that was blown away is taken out once it has faded.
  useEffect(() => {
    if (before === null) return;
    const timer = window.setTimeout(() => setBefore(null), 700);
    return () => clearTimeout(timer);
  }, [before, now]);

  // Every splash is fetched and unpacked ahead of time, one after another, so
  // a tap never has to wait for its picture. Movement stops out of view.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let live = true;
    const warm: HTMLImageElement[] = [];
    const timer = window.setTimeout(async () => {
      for (const p of items) {
        if (!live) return;
        const img = new Image();
        img.sizes = SPLASH_SIZES;
        img.srcset = splashSet(p.slug);
        warm.push(img);
        await img.decode().catch(() => {});
      }
    }, 900);
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-away", !e.isIntersecting));
    io.observe(el);
    return () => {
      live = false;
      clearTimeout(timer);
      io.disconnect();
    };
  }, []);

  // The first blast, once the page has settled.
  useEffect(() => {
    const timer = window.setTimeout(() => burstFrom(bottle.current, items[0].hex.glow, 1), 450);
    return () => clearTimeout(timer);
  }, []);

  // Bottle, splash and name shift by different amounts with the pointer.
  useEffect(() => {
    const el = root.current;
    if (!el || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        el.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  const pick = (i: number) => {
    setAuto(false);
    show(i);
  };

  const layers = before === null ? [now] : [before, now];
  return (
    <section
      ref={root}
      className="burst-hero"
      data-scene
      style={{ "--accent": current.hex.accent, "--glow": current.hex.glow } as React.CSSProperties}
    >
      <div className="burst-stage">
        {layers.map((i) => {
          const p = items[i];
          const name = p.name[locale];
          return (
            <div key={p.slug} className={`burst-layer${i === now ? " is-in" : " is-out"}`} aria-hidden={i !== now} style={{ "--glow": p.hex.glow, "--accent": p.hex.accent } as React.CSSProperties}>
              <span className="burst-name" aria-hidden="true" style={{ "--letters": Math.max(4, name.length) } as React.CSSProperties}>
                {name}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="burst-splash" src={splashImage(p.slug, 1600)} srcSet={splashSet(p.slug)} sizes={SPLASH_SIZES} alt="" width={1600} height={1156} decoding="async" fetchPriority={i === 0 ? "high" : "auto"} />
              <div className="burst-bottle" ref={i === now ? bottle : undefined}>
                <Link href={href(locale, `/shop/${p.slug}`)} tabIndex={i === now ? 0 : -1}>
                  <Bottle product={p} eager className="shine-auto" sizes="(max-width: 700px) 56vw, 28vw" />
                </Link>
              </div>
            </div>
          );
        })}
        <span key={now} className="burst-ring" aria-hidden="true" />
      </div>

      <div className="container burst-front">
        <div className="burst-claim">{children}</div>
        <div className="burst-info">
          <p className="burst-info-name">{current.name[locale]}</p>
          <p className="burst-info-character">{current.character[locale]}</p>
          <p className="burst-info-price">
            {current.available ? `${t.common.from} ${formatPrice(sizes[0].price, locale)}` : t.common.comingSoon}
          </p>
          <div className="burst-swatches" role="group" aria-label={t.home.pickColour}>
            {items.map((p, i) => (
              <button
                key={p.slug}
                type="button"
                className={`burst-swatch${i === now ? " is-on" : ""}`}
                style={{ "--glow": p.hex.glow } as React.CSSProperties}
                aria-pressed={i === now}
                aria-label={p.name[locale]}
                title={p.name[locale]}
                onClick={() => pick(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
