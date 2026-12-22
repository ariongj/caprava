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
const FRAMES = 51;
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

    const captions = [...el.querySelectorAll<HTMLElement>(".boom-caption")];
    let set = WIDE;
    let frames: (HTMLImageElement | null)[] = [];
    let started = false;
    let raf = 0;
    let shown = -1;
    let at = 0;
    let tint = "";

    // Coarse to fine, so the scene can already play while the rest arrives.
    const load = () => {
      started = true;
      const mine = (frames = new Array(FRAMES).fill(null));
      const { dir } = set;
      const order: number[] = [];
      for (const step of [10, 5, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
      let next = 0;
      const one = () => {
        if (next >= order.length || mine !== frames) return;
        const i = order[next++];
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          mine[i] = img;
          if (mine === frames) {
            shown = -1;
            wake();
          }
          one();
        };
        img.onerror = one;
        img.src = src(dir, i);
      };
      for (let k = 0; k < 6; k++) one();
    };

    const resize = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      const best = r.width / r.height < 0.62 ? TALL : WIDE;
      if (best !== set) {
        set = best;
        if (started) load();
      }
      const k = Math.max(r.width / set.w, r.height / set.h);
      if (labels.current) {
        labels.current.style.width = `${LABEL.width * k}px`;
        labels.current.style.top = `${r.height / 2 + LABEL.top * k}px`;
      }
      shown = -1;
      wake();
    };

    const nearest = (i: number) => {
      for (let d = 0; d < FRAMES; d++) {
        if (frames[i - d]) return i - d;
        if (frames[i + d]) return i + d;
      }
      return -1;
    };

    const progress = () => {
      const r = el.getBoundingClientRect();
      return clamp(-r.top / (r.height - window.innerHeight));
    };

    const tick = () => {
      raf = 0;
      const p = progress();
      // Ease towards the scroll position, so wheel steps do not show.
      at += (p - at) * 0.16;
      if (Math.abs(p - at) < 0.0006) at = p;
      const time = clamp((at - 0.07) / 0.83);
      const i = nearest(Math.round(time * (FRAMES - 1)));
      if (i >= 0 && i !== shown) {
        const img = frames[i]!;
        const k = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
        const w = img.naturalWidth * k;
        const h = img.naturalHeight * k;
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
        shown = i;
      }
      const flash = clamp(1 - Math.abs(time - 0.05) / 0.05).toFixed(2);
      if (light.current && light.current.style.opacity !== flash) {
        light.current.style.opacity = flash;
        light.current.style.visibility = Number(flash) ? "visible" : "hidden";
      }
      labels.current?.setAttribute("data-show", time <= 0.5 / (FRAMES - 1) ? "from" : time >= 1 - 0.5 / (FRAMES - 1) ? "to" : "");
      captions.forEach((c) => {
        const a = Number(c.dataset.from);
        const b = Number(c.dataset.to);
        c.classList.toggle("is-on", at >= a && at < b);
      });
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5) {
        const color = (time < 0.5 ? from : to).hex.glow;
        if (color !== tint) tintPage((tint = color));
      } else tint = "";
      if (at !== p) wake();
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started) load();
      },
      { rootMargin: "120% 0px" },
    );
    io.observe(el);
    resize();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      frames = [];
      el.classList.remove("is-live");
      window.removeEventListener("scroll", wake);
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
          <source media="(max-width: 700px)" srcSet={src("tall", 14)} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("wide", 14)} alt={t.boom.alt} width={WIDE.w} height={WIDE.h} loading="lazy" decoding="async" />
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
