import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import { CloseUps, CollectionImage, Steps } from "@/components/Sections";
import { PageHero } from "@/components/PageHero";
import { SectionTitle } from "@/components/Sparkle";
import { href } from "@/lib/format";
import { getDictionary, isLocale } from "@/lib/i18n";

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

  return (
    <>
      <PageHero slug="ambre" title={s.title} text={s.lead} />
      <div className="story-image">
        <CollectionImage alt={s.imageAlt} eager />
      </div>

      <div className="container" data-calm>
        <section className="section story-split">
          <h2>{s.ideaTitle}</h2>
          <div className="prose">
            {s.idea.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="story-split story-split-tight">
            <h2>{s.bottleTitle}</h2>
            <div className="prose">
              {s.bottle.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <CloseUps t={t} />
        </section>

        <section className="section">
          <SectionTitle title={t.steps.title} />
          <Steps t={t} />
        </section>

        <section className="section">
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
