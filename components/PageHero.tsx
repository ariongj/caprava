import { getProduct, splashImage } from "@/lib/products";
import { Bottle } from "./Bottle";

// The opening of an inner page: its title, and one fragrance bursting in from
// the side.
export function PageHero({ slug, title, text, eyebrow, compact = false }: { slug: string; title: string; text?: string; eyebrow?: string; compact?: boolean }) {
  const p = getProduct(slug)!;
  return (
    <section className={`page-top${compact ? " is-compact" : ""}`} style={{ "--glow": p.hex.glow, "--accent": p.hex.accent } as React.CSSProperties} data-page-tint={p.hex.glow} data-scene>
      <div className="page-top-art" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="page-top-splash" src={splashImage(slug, 1600)} srcSet={`${splashImage(slug, 800)} 800w, ${splashImage(slug, 1600)} 1600w`} sizes="(max-width: 760px) 130vw, 75vw" alt="" width={1600} height={1156} decoding="async" fetchPriority="high" />
        <span className="page-top-bottle">
          <Bottle product={p} eager decorative className="shine-auto" sizes="(max-width: 760px) 34vw, 22vw" />
        </span>
      </div>
      <div className="container page-top-body">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {text && <p className="lead">{text}</p>}
      </div>
    </section>
  );
}
