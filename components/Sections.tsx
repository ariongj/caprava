import Link from "next/link";
import { asset } from "@/lib/asset";
import { href } from "@/lib/format";
import type { Dictionary, Locale } from "@/lib/i18n";
import { notes, products } from "@/lib/products";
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
      <CollectionImage alt={alt} />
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

// Invitation to the fragrance finder, with the whole collection fanned out.
export function FinderCta({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <section className="finder-cta">
      <div className="finder-cta-bottles" aria-hidden="true">
        {products.map((p, i) => (
          <span key={p.slug} className="finder-cta-bottle" style={{ "--i": i, "--glow": p.hex.glow } as React.CSSProperties}>
            <Bottle product={p} sizes="120px" decorative />
          </span>
        ))}
      </div>
      <div className="finder-cta-body">
        <p className="eyebrow">
          <Icon name="compass" /> {t.finderCta.eyebrow}
        </p>
        <h2>{t.finderCta.title}</h2>
        <p className="lead">{t.finderCta.text}</p>
        <Link href={href(locale, "/finder")} className="button">
          {t.finderCta.cta} <Icon name="arrow" />
        </Link>
      </div>
    </section>
  );
}
