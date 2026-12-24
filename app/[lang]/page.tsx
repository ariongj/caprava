import Link from "next/link";
import { notFound } from "next/navigation";
import { ColourStrips } from "@/components/ColourStrips";
import { Explosion } from "@/components/Explosion";
import { HeroBurst } from "@/components/HeroBurst";
import { ScentStage } from "@/components/ScentStage";
import { CloseUps, FinderCta, Marquee, Statement, TrustBar, TwoSizes } from "@/components/Sections";
import { SectionTitle } from "@/components/Sparkle";
import { href } from "@/lib/format";
import { getDictionary, isLocale } from "@/lib/i18n";
import { products } from "@/lib/products";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <HeroBurst>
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
      </HeroBurst>

      <Explosion />

      <Marquee locale={lang} />

      <section className="section">
        <div className="container">
          <SectionTitle title={t.home.collectionTitle} text={t.home.collectionText} />
        </div>
        <div data-scene>
          <ColourStrips />
        </div>
      </section>

      <section className="section container">
        <SectionTitle title={t.dna.title} text={t.dna.text} />
        <ScentStage slugs={["violette", ...products.map((p) => p.slug).filter((s) => s !== "violette")]} />
      </section>

      <Statement title={t.home.statementTitle} text={t.home.statementText} alt={t.story.imageAlt} />

      <section className="section container">
        <SectionTitle title={t.home.pillarsTitle} />
        <CloseUps t={t} />
      </section>

      <section className="section container">
        <SectionTitle title={t.home.formatsTitle} />
        <TwoSizes locale={lang} t={t} />
      </section>

      <FinderCta locale={lang} t={t} />

      <div className="container">
        <TrustBar t={t} />
      </div>
    </>
  );
}
