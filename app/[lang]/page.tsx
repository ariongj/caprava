import Link from "next/link";
import { notFound } from "next/navigation";
import { Bottle } from "@/components/Bottle";
import { Icon, type IconName } from "@/components/Icon";
import { NotesPalette } from "@/components/Notes";
import { FinderCta, Marquee, Statement, Steps, TrustBar } from "@/components/Sections";
import { WishButton } from "@/components/WishButton";
import { ProductName } from "@/components/Wordmark";
import { Divider, SectionTitle } from "@/components/Sparkle";
import { sizes } from "@/lib/config";
import { formatPrice, href } from "@/lib/format";
import { fill, getDictionary, isLocale } from "@/lib/i18n";
import { products } from "@/lib/products";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const featured = products.filter((p) => p.featured);
  const her = products.filter((p) => p.gender === "her");
  const him = products.filter((p) => p.gender === "him");

  return (
    <>
      <section className="hero">
        <div className="smoke" aria-hidden="true" />
        <div className="container hero-inner">
          <blockquote className="hero-quote">
            <span className="quote-mark" aria-hidden="true">“</span>
            <p>{t.home.quote}</p>
            <p className="hero-answer">{t.home.quoteAnswer}</p>
          </blockquote>
          <div className="hero-bottles">
            <Link href={href(lang, `/shop/${featured[1].slug}`)} className="hero-tile hero-tile-back bottle-glow reflect" style={{ "--glow": featured[1].hex.glow } as React.CSSProperties}>
              <Bottle product={featured[1]} eager className="shine-auto" sizes="(max-width: 860px) 45vw, 20vw" />
            </Link>
            <Link href={href(lang, `/shop/${featured[0].slug}`)} className="hero-tile hero-tile-front bottle-glow reflect" style={{ "--glow": featured[0].hex.glow } as React.CSSProperties}>
              <Bottle product={featured[0]} eager className="shine-auto shine-late" sizes="(max-width: 860px) 50vw, 24vw" />
            </Link>
          </div>
          <div className="hero-claim">
            <p className="hero-line1">{t.home.heroLine1}</p>
            <h1 className="hero-line2">{t.home.heroLine2}</h1>
            <div className="hero-ctas">
              <Link href={href(lang, "/shop")} className="button">
                {t.home.heroCta}
              </Link>
              <Link href={href(lang, "/finder")} className="button button-ghost">
                {t.home.heroSecondary}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Marquee locale={lang} />
      <div className="container">
        <TrustBar t={t} />
      </div>

      <section className="section container">
        <Divider />
        <SectionTitle eyebrow={t.home.featuredEyebrow} title={t.home.featuredTitle} text={t.home.featuredText} />
        <div className="launch-grid">
          {featured.map((p) => (
            <Link
              key={p.slug}
              href={href(lang, `/shop/${p.slug}`)}
              className="launch-card"
              style={{ "--accent": p.hex.accent, "--glow": p.hex.glow } as React.CSSProperties}
            >
              <div className="launch-media bottle-glow reflect">
                <Bottle product={p} className="launch-bottle" />
                <WishButton slug={p.slug} className="on-media" />
              </div>
              <div className="launch-body">
                <p className="eyebrow">
                  {p.gender === "her" ? t.common.forHer : t.common.forHim} · {p.color[lang]}
                </p>
                <h3>
                  <ProductName name={p.name[lang]} />
                </h3>
                <p className="launch-character">{p.character[lang]}</p>
                <p className="muted">{p.tagline[lang]}</p>
                <p className="launch-price">
                  {sizes.map((s) => `${s.ml} ML — ${formatPrice(s.price, lang)}`).join("  ·  ")}
                </p>
                <span className="text-link">{t.common.discover} →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section container">
        <Divider side="right" />
        <SectionTitle eyebrow={t.home.collectionEyebrow} title={t.home.collectionTitle} text={t.home.collectionText} />
        <div className="collection">
          {[
            { label: t.common.forHer, items: her },
            { label: t.common.forHim, items: him },
          ].map((group) => (
            <div key={group.label} className="collection-group">
              <p className="collection-label">{group.label}</p>
              <div className="collection-row">
                {group.items.map((p) => (
                  <Link key={p.slug} href={href(lang, `/shop/${p.slug}`)} className="collection-item" style={{ "--glow": p.hex.glow } as React.CSSProperties}>
                    <span className="collection-media bottle-glow">
                      <Bottle product={p} className="collection-bottle" />
                    </span>
                    <span className="collection-color">{p.color[lang]}</span>
                    <span className="collection-character">{p.name[lang]}</span>
                    {!p.available && <span className="badge badge-quiet">{t.common.comingSoon}</span>}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <Statement title={t.home.statementTitle} text={t.home.statementText} alt={t.story.imageAlt} />

      <section className="section container">
        <Divider />
        <SectionTitle title={t.home.pillarsTitle} />
        <div className="pillars">
          {t.home.pillars.map((p, i) => (
            <div key={p.title} className="pillar">
              <span className="pillar-icon">
                <Icon name={(["drop", "diamond", "shield"] as IconName[])[i]} />
              </span>
              <h3>{p.title}</h3>
              <p className="muted">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="section container">
        <FinderCta locale={lang} t={t} />
      </div>

      <section className="section container">
        <Divider side="right" />
        <SectionTitle eyebrow={t.dna.eyebrow} title={t.dna.title} text={t.dna.text} />
        <NotesPalette locale={lang} t={t} />
      </section>

      <section className="section container">
        <Divider />
        <SectionTitle title={t.home.formatsTitle} />
        <div className="formats">
          {t.home.formats.map((f) => {
            const size = sizes.find((s) => s.ml === f.ml)!;
            return (
              <div key={f.ml} className="format">
                <Bottle product={featured[0]} ml={f.ml} className="format-bottle" />
                <div>
                  <p className="format-ml">{f.ml} ML</p>
                  <h3>{f.title}</h3>
                  <p className="muted">{f.text}</p>
                  <p className="format-price">{formatPrice(size.price, lang)}</p>
                  <p className="format-sprays">
                    <Icon name="spray" /> {fill(t.product.sprays, { n: String(f.ml * 10) })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section container">
        <Divider side="right" />
        <SectionTitle eyebrow={t.steps.eyebrow} title={t.steps.title} />
        <Steps t={t} />
      </section>
    </>
  );
}
