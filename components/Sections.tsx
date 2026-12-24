import Link from "next/link";
import { asset } from "@/lib/asset";
import { sizes } from "@/lib/config";
import { formatPrice, href } from "@/lib/format";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import { getProduct, notes, products } from "@/lib/products";
import { Bottle } from "./Bottle";
import { Icon, type IconName } from "./Icon";
import { SparkleIcon } from "./Sparkle";

// Delivery, payment, authenticity and returns at a glance.
export function TrustBar({ t, compact = false }: { t: Dictionary; compact?: boolean }) {
  return (
    <ul className={`trust${compact ? " is-compact" : ""}`}>
      {t.trust.map((item) => (
        <li key={item.title}>
          <span className="trust-icon">
            <Icon name={item.icon as IconName} />
          </span>
          <span>
            <strong>{item.title}</strong>
            <span className="muted small">{item.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// The ingredients, drifting slowly across the page.
export function Marquee({ locale }: { locale: Locale }) {
  const words = Object.values(notes).map((n) => n.name[locale]);
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <span key={copy} className="marquee-group">
            {words.map((w, i) => (
              <span key={`${copy}-${i}`} className="marquee-item">
                {w}
                <SparkleIcon className="marquee-star" />
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

// How a fragrance is made, step by step.
export function Steps({ t }: { t: Dictionary }) {
  return (
    <ol className="milestones">
      {t.steps.items.map((m, i) => (
        <li key={m.title}>
          <span className="milestone-dot" aria-hidden="true" />
          <span className="milestone-year">{i + 1}</span>
          <strong>{m.title}</strong>
          <span className="muted">{m.text}</span>
        </li>
      ))}
    </ol>
  );
}

// The whole collection in one picture, with a line of text over it.
export function Statement({ title, text, alt }: { title: string; text: string; alt: string }) {
  return (
    <section className="statement">
      <div className="statement-picture">
        <CollectionImage alt={alt} />
      </div>
      <div className="container statement-body">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </section>
  );
}

export function CollectionImage({ alt, eager = false }: { alt: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="collection-image"
      src={asset("/collection-2200.webp")}
      srcSet={`${asset("/collection-1100.webp")} 1100w, ${asset("/collection-2200.webp")} 2200w`}
      sizes="100vw"
      width={2200}
      height={900}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}

// The perfume, the glass and the cap, seen from close by.
export function CloseUps({ t }: { t: Dictionary }) {
  return (
    <div className="closeups">
      {t.home.pillars.map((p, i) => {
        const name = ["scent", "glass", "cap"][i];
        return (
          <figure key={p.title} className="closeup">
            <span className="closeup-picture">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/detail/${name}-1000.webp`)} srcSet={`${asset(`/detail/${name}-500.webp`)} 500w, ${asset(`/detail/${name}-1000.webp`)} 1000w`} sizes="(max-width: 760px) 78vw, 33vw" alt="" width={1000} height={1200} loading="lazy" decoding="async" />
            </span>
            <figcaption>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

// Both sizes next to each other at their true scale.
export function TwoSizes({ locale, t }: { locale: Locale; t: Dictionary }) {
  const product = getProduct("ambre")!;
  return (
    <div className="duo" data-scene style={{ "--glow": product.hex.glow, "--accent": product.hex.accent } as React.CSSProperties}>
      {t.home.formats.map((f) => {
        const size = sizes.find((s) => s.ml === f.ml)!;
        return (
          <Link key={f.ml} href={href(locale, "/shop")} className="duo-half">
            <span className="duo-number" aria-hidden="true">
              {f.ml}
            </span>
            <Bottle product={product} ml={f.ml} className="duo-bottle" sizes="(max-width: 760px) 48vw, 340px" />
            <span className="duo-text">
              <strong>{f.ml} ML</strong>
              <em>{f.title}</em>
              <span>{f.text}</span>
              <span className="duo-price">
                {formatPrice(size.price, locale)}
                <span>
                  <Icon name="spray" /> {fill(t.product.sprays, { n: String(f.ml * 10) })}
                </span>
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

// Invitation to the fragrance finder, with the whole collection fanned out.
export function FinderCta({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <section className="finder-cta">
      <div className="container finder-cta-body">
        <h2>{t.finderCta.title}</h2>
        <p className="lead">{t.finderCta.text}</p>
        <Link href={href(locale, "/finder")} className="button button-large">
          {t.finderCta.cta} <Icon name="arrow" />
        </Link>
      </div>
      <div className="finder-cta-bottles" aria-hidden="true">
        {products.map((p, i) => (
          <span key={p.slug} className="finder-cta-bottle" style={{ "--i": i } as React.CSSProperties}>
            <Bottle product={p} sizes="(max-width: 760px) 22vw, 190px" decorative />
          </span>
        ))}
      </div>
    </section>
  );
}
