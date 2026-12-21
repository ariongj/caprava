import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bottle } from "@/components/Bottle";
import { Icon, type IconName } from "@/components/Icon";
import { CollectionImage, Steps } from "@/components/Sections";
import { Divider, SectionTitle } from "@/components/Sparkle";
import { href } from "@/lib/format";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getProduct } from "@/lib/products";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return { title: t.nav.story, description: t.story.lead, alternates: { canonical: `/${lang}/story` } };
}

export default async function Story({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const s = t.story;
  const shown = getProduct("ambre")!;

  return (
    <>
      <section className="page-hero">
        <div className="smoke" aria-hidden="true" />
        <div className="container">
          <SectionTitle as="h1" title={s.title} text={s.lead} />
        </div>
      </section>
      <div className="story-image">
        <CollectionImage alt={s.imageAlt} eager />
      </div>

      <div className="container">
        <section className="section story-split">
          <Divider />
          <h2>{s.ideaTitle}</h2>
          <div className="prose">
            {s.idea.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        <section className="section story-bottle">
          <Divider side="right" />
          <div className="story-bottles" style={{ "--glow": shown.hex.glow } as React.CSSProperties}>
            <span className="bottle-glow reflect">
              <Bottle product={shown} sizes="(max-width: 800px) 50vw, 22vw" />
            </span>
            <span className="reflect">
              <Bottle product={shown} ml={15} sizes="(max-width: 800px) 50vw, 22vw" />
            </span>
          </div>
          <div className="prose">
            <h2>{s.bottleTitle}</h2>
            {s.bottle.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        <section className="section">
          <Divider />
          <SectionTitle eyebrow={t.steps.eyebrow} title={t.steps.title} />
          <Steps t={t} />
        </section>

        <section className="section">
          <Divider side="right" />
          <SectionTitle title={s.valuesTitle} />
          <div className="pillars">
            {s.values.map((v, i) => (
              <div key={v.title} className="pillar">
                <span className="pillar-icon">
                  <Icon name={(["diamond", "leaf", "drop"] as IconName[])[i]} />
                </span>
                <h3>{v.title}</h3>
                <p className="muted">{v.text}</p>
              </div>
            ))}
          </div>
          <div className="hero-ctas story-ctas">
            <Link href={href(lang, "/shop")} className="button">
              {t.home.heroCta}
            </Link>
            <Link href={href(lang, "/finder")} className="button button-ghost">
              {t.home.heroSecondary}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
