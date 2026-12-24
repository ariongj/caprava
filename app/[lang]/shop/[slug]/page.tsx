import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { PdpBottle } from "@/components/PdpBottle";
import { EmailCapture } from "@/components/Forms";
import { KeyNotes } from "@/components/Notes";
import { ProductCard } from "@/components/ProductCard";
import { ScentStage } from "@/components/ScentStage";
import { Icon } from "@/components/Icon";
import { TrustBar } from "@/components/Sections";
import { SectionTitle } from "@/components/Sparkle";
import { StickyBuyBar } from "@/components/StickyBuyBar";
import { WishButton } from "@/components/WishButton";
import { ProductName } from "@/components/Wordmark";
import { site, sizes } from "@/lib/config";
import { href } from "@/lib/format";
import { getDictionary, isLocale, locales } from "@/lib/i18n";
import { getProduct, products, splashImage } from "@/lib/products";

export function generateStaticParams() {
  return locales.flatMap((lang) => products.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const product = getProduct(slug);
  if (!isLocale(lang) || !product) return {};
  const name = product.name[lang];
  return {
    title: `${name} — ${product.character[lang]}`,
    description: product.description[lang],
    alternates: { canonical: `/${lang}/shop/${slug}`, languages: { sq: `/sq/shop/${slug}`, en: `/en/shop/${slug}` } },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const product = getProduct(slug);
  if (!isLocale(lang) || !product) notFound();
  const t = getDictionary(lang);
  const name = product.name[lang];
  const related = products
    .filter((p) => p.slug !== product.slug && p.available)
    .sort((a, b) => Number(b.gender === product.gender) - Number(a.gender === product.gender))
    .slice(0, 3);

  const jsonLd = product.available
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: `${site.name} ${name}`,
        brand: { "@type": "Brand", name: site.name },
        description: product.description[lang],
        offers: sizes.map((s) => ({
          "@type": "Offer",
          name: `${s.ml} ML`,
          price: s.price,
          priceCurrency: "EUR",
          availability: site.preorder ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
          url: `${site.url}/${lang}/shop/${product.slug}`,
        })),
      }
    : null;

  return (
    <div className="pdp-page" data-mist-slug={product.slug} style={{ "--accent": product.hex.accent, "--glow": product.hex.glow } as React.CSSProperties}>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <div className="pdp-top">
      <div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href={href(lang, "/shop")}>{t.nav.shop}</Link>
        <span aria-hidden="true">/</span>
        <Link href={href(lang, `/shop?for=${product.gender}`)}>{product.gender === "her" ? t.common.forHer : t.common.forHim}</Link>
        <span aria-hidden="true">/</span>
        <span>{name}</span>
      </nav>

      <div className="pdp">
        <div className="pdp-media">
          <PdpBottle slug={product.slug} />
        </div>
        <div className="pdp-info">
          <p className="eyebrow">
            {product.gender === "her" ? t.common.forHer : t.common.forHim} · {product.color[lang]}
          </p>
          <h1 className="pdp-name">
            <ProductName name={name} />
          </h1>
          <p className="pdp-character">{product.character[lang]}</p>
          <p className="pdp-description">{product.description[lang]}</p>
          <KeyNotes product={product} locale={lang} t={t} />

          {product.available ? (
            <AddToCart slug={product.slug} />
          ) : (
            <div className="notify-box">
              <h2>{t.product.notifyTitle}</h2>
              <p className="muted">{t.product.notifyText}</p>
              <EmailCapture kind="notify" product={product.slug} placeholder={t.home.newsletterPlaceholder} cta={t.common.notifyMe} thanks={t.product.notifyThanks} />
            </div>
          )}

          <WishButton slug={product.slug} withLabel className="pdp-wish" />

          <div className="accordion">
            <details>
              <summary>
                <Icon name="spray" /> {t.product.howTo}
              </summary>
              <ul className="accordion-list">
                {t.product.howToText.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
            <details>
              <summary>
                <Icon name="truck" /> {t.product.delivery}
              </summary>
              <ul className="accordion-list">
                {t.product.deliveryText.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      </div>

      </div>
      </div>

      {product.available && <StickyBuyBar slug={product.slug} name={name} />}

      <section className="section container">
        <SectionTitle title={t.product.notes} />
        <ScentStage slugs={[product.slug]} />
      </section>

      <section className="tagline">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={splashImage(product.slug, 1600)} srcSet={`${splashImage(product.slug, 800)} 800w, ${splashImage(product.slug, 1600)} 1600w`} sizes="100vw" alt="" width={1600} height={1156} loading="lazy" decoding="async" />
        <p className="container">{product.tagline[lang]}</p>
      </section>

      {related.length > 0 && (
        <section className="section container">
          <SectionTitle title={t.product.related} />
          <div className="product-grid is-row">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} locale={lang} t={t} />
            ))}
          </div>
        </section>
      )}

      <div className="container">
        <TrustBar t={t} />
      </div>
    </div>
  );
}
