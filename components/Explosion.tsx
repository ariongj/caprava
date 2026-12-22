"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/asset";
import { tintPage } from "@/lib/burst";
import { href } from "@/lib/format";
import { labelSvg } from "@/lib/label";
import { getProduct, notes, type NoteKey } from "@/lib/products";
import { useI18n } from "./I18nProvider";

// The two bottles rendered by scripts/bottles/explode.py, and how many frames.
const FROM = "rouge";
const TO = "violette";
const FRAMES = 99;
const KEEP = 8;
const AHEAD = 12;
const WIDE = { dir: "wide", w: 1440, h: 900 };
const TALL = { dir: "tall", w: 560, h: 900 };
// The closed bottle's lettering, in frame pixels: its width, and its top edge
// measured from the middle of the frame.
const LABEL = { width: 483, top: -378 };

const src = (dir: string, i: number) => asset(`/explosion/${dir}/${String(i).padStart(2, "0")}.webp`);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Scroll drives the scene: the bottle bursts, its perfume changes colour in
// the air, and it closes again as another fragrance.
export function Explosion() {
  const { locale, t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const from = getProduct(FROM)!;
  const to = getProduct(TO)!;

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("is-live");

    const captions = [...el.querySelectorAll<HTMLElement>(".boom-caption")].map((c) => ({
      c,
      from: Number(c.dataset.from),
      to: Number(c.dataset.to),
      on: false,
    }));
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = Boolean(net?.saveData || (net?.effectiveType && net.effectiveType !== "4g"));

    // Frames are kept packed (files) and unpacked off the main thread just
    // ahead of where the scroll is heading. Every KEEP-th stays unpacked, so
    // a fast flick always has something close to show.
    let set = WIDE;
    let files: (Blob | null)[] = [];
    let ready = new Map<number, ImageBitmap>();
    let unpacking = new Set<number>();
    let wanted = 0; // 0 nothing yet, 1 the coarse frames, 2 all of them
    let raf = 0;
    let shown = -1;
    let want = 0;
    let heading = 1;
    let at = -1;
    let last = 0;
    let tint = "";
    let label = "";

    const unpack = () => {
      const mine = ready;
      const busy = unpacking;
      const next = (i: number) => {
        if (busy.size >= 3 || i < 0 || i >= FRAMES || !files[i] || mine.has(i) || busy.has(i)) return;
        busy.add(i);
        createImageBitmap(files[i]!)
          .then((bitmap) => {
            busy.delete(i);
            if (mine !== ready) return bitmap.close();
            mine.set(i, bitmap);
            if (Math.abs(i - want) < Math.abs(shown - want) || shown < 0) wake();
            unpack();
          })
          .catch(() => {
            // Not retried: the neighbouring frames stand in for it.
            files[i] = null;
            busy.delete(i);
          });
      };
      for (let d = 0; d <= AHEAD; d++) {
        next(want + d * heading);
        if (d <= AHEAD / 3) next(want - d * heading);
      }
      for (let i = 0; i < FRAMES; i += KEEP) next(i);
      for (const [i, bitmap] of mine) {
        if (i % KEEP && i !== shown && Math.abs(i - want) > AHEAD + 4) {
          bitmap.close();
          mine.delete(i);
        }
      }
    };

    // Coarse to fine, so the scene can already play while the rest arrives.
    const load = (level: number) => {
      if (level <= wanted) return;
      wanted = level;
      const mine = files;
      const { dir } = set;
      const steps = level === 1 ? [KEEP] : slow ? [KEEP, 4, 2] : [KEEP, 4, 2, 1];
      const order = [...new Set(steps.flatMap((step) => Array.from({ length: Math.ceil(FRAMES / step) }, (_, k) => k * step)))].filter((i) => !mine[i]);
      const one = async (): Promise<void> => {
        const i = order.shift();
        if (i === undefined || mine !== files) return;
        try {
          const res = await fetch(src(dir, i));
          if (res.ok) mine[i] = await res.blob();
          if (mine === files) unpack();
        } catch {
          // Offline for a moment: the frames that did arrive still play.
        }
        return one();
      };
      for (let k = 0; k < 6; k++) void one();
    };

    const drop = () => {
      ready.forEach((bitmap) => bitmap.close());
      ready = new Map();
      unpacking = new Set();
      files = new Array(FRAMES).fill(null);
      shown = -1;
    };

    const resize = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const best = w / h < 0.62 ? TALL : WIDE;
      if (best !== set || !files.length) {
        const level = wanted;
        set = best;
        wanted = 0;
        drop();
        // The canvas has the size of the pictures; CSS scales it to the screen.
        cv.width = set.w;
        cv.height = set.h;
        load(level);
      }
      const k = Math.max(w / set.w, h / set.h);
      if (labels.current) {
        labels.current.style.width = `${LABEL.width * k}px`;
        labels.current.style.top = `${h / 2 + LABEL.top * k}px`;
      }
      wake();
    };

    const nearest = () => {
      let best = -1;
      for (const i of ready.keys()) if (best < 0 || Math.abs(i - want) < Math.abs(best - want)) best = i;
      return best;
    };

    const tick = (now: number) => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const height = window.innerHeight;
      const p = clamp(-r.top / (r.height - height));
      // Glide towards the scroll position at the same pace on every screen,
      // so wheel steps do not show.
      const dt = Math.min(64, now - last);
      last = now;
      if (at < 0 || r.top > height * 1.5 || r.bottom < -height * 0.5) at = p;
      const step = (p - at) * (1 - Math.exp(-dt / 95));
      at = Math.abs(p - at) < 0.0004 ? p : at + step;
      const time = clamp((at - 0.07) / 0.83);

      const target = Math.round(time * (FRAMES - 1));
      if (target !== want) {
        heading = target > want ? 1 : -1;
        want = target;
        unpack();
      }
      const i = nearest();
      if (i >= 0 && i !== shown) {
        ctx.clearRect(0, 0, set.w, set.h);
        ctx.drawImage(ready.get(i)!, 0, 0);
        shown = i;
      }

      const flash = clamp(1 - Math.abs(time - 0.05) / 0.05).toFixed(2);
      if (light.current && light.current.style.opacity !== flash) light.current.style.opacity = flash;
      const which = shown === 0 ? "from" : shown === FRAMES - 1 ? "to" : "";
      if (which !== label) labels.current?.setAttribute("data-show", (label = which));
      for (const c of captions) {
        const on = at >= c.from && at < c.to;
        if (on !== c.on) c.c.classList.toggle("is-on", (c.on = on));
      }
      if (r.top < height * 0.5 && r.bottom > height * 0.5) {
        const color = (time < 0.5 ? from : to).hex.glow;
        if (color !== tint) tintPage((tint = color));
      } else tint = "";
      if (at !== p) wake();
    };
    // Only listens to the scroll while the scene is on or near the screen.
    let near = false;
    const onScroll = () => {
      if (near) wake();
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const close = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        wake();
      },
      { rootMargin: "60% 0px" },
    );
    close.observe(el);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) load(2);
      },
      { rootMargin: "120% 0px" },
    );
    io.observe(el);
    resize();
    // A first helping once the opening screen has loaded.
    const early = window.setTimeout(() => !slow && load(1), 2500);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      io.disconnect();
      close.disconnect();
      clearTimeout(early);
      cancelAnimationFrame(raf);
      drop();
      el.classList.remove("is-live");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
    };
  }, [from, to]);

  const list = (keys: NoteKey[]) => keys.map((k) => notes[k].name[locale]).join(", ");
  const shared = from.notes.middle.filter((k) => to.notes.middle.includes(k));
  const beats = [
    { from: -1, to: 0.09, color: from.hex.accent, eyebrow: from.name[locale], title: t.boom.title, text: t.boom.text },
    { from: 0.14, to: 0.34, color: from.hex.accent, eyebrow: `${from.name[locale]} · ${t.dna.top.title}`, title: list(from.notes.top), text: t.dna.top.subtitle },
    { from: 0.37, to: 0.57, color: to.hex.accent, eyebrow: `${from.name[locale]} + ${to.name[locale]} · ${t.dna.middle.title}`, title: list(shared), text: t.dna.middle.subtitle },
    { from: 0.6, to: 0.82, color: to.hex.accent, eyebrow: `${to.name[locale]} · ${t.dna.base.title}`, title: list(to.notes.base), text: t.dna.base.subtitle },
  ];

  return (
    <section ref={root} className="boom" data-scene aria-label={t.boom.title}>
      <div className="boom-pin">
        <picture className="boom-still">
          <source media="(max-width: 700px)" srcSet={src("tall", 28)} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("wide", 28)} alt={t.boom.alt} width={WIDE.w} height={WIDE.h} loading="lazy" decoding="async" />
        </picture>
        <canvas ref={canvas} className="boom-canvas" aria-hidden="true" />
        <div ref={labels} className="boom-labels" aria-hidden="true">
          <span className="is-from" dangerouslySetInnerHTML={{ __html: labelSvg(from.name.en, 75) }} />
          <span className="is-to" dangerouslySetInnerHTML={{ __html: labelSvg(to.name.en, 75) }} />
        </div>
        <span ref={light} className="boom-flash" aria-hidden="true" />
        <div className="container boom-captions">
          {beats.map((b, i) => (
            <div key={b.eyebrow} className={`boom-caption${i % 2 ? " is-right" : ""}`} data-from={b.from} data-to={b.to} style={{ "--accent": b.color } as React.CSSProperties}>
              <p className="boom-eyebrow">{b.eyebrow}</p>
              <h2>{b.title}</h2>
              <p>{b.text}</p>
            </div>
          ))}
          <div className="boom-caption is-right" data-from={0.88} data-to={2} style={{ "--accent": to.hex.accent } as React.CSSProperties}>
            <p className="boom-eyebrow">{to.name[locale]}</p>
            <h2>{to.tagline[locale]}</h2>
            <p>{to.character[locale]}</p>
            <Link href={href(locale, `/shop/${to.slug}`)} className="button">
              {t.common.discover} {to.name[locale]}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
