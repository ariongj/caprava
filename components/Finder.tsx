"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fill } from "@/lib/i18n";
import { href } from "@/lib/format";
import { burstFrom, tintPage } from "@/lib/burst";
import { getProduct, moods, noteImage, splashImage, type Mood, type Product } from "@/lib/products";
import { Bottle } from "./Bottle";
import { Icon, type IconName } from "./Icon";
import { useI18n } from "./I18nProvider";
import { ProductName } from "./Wordmark";

// Suggestion and runner-up for each scent family. The first of each pair must
// be a fragrance that is on sale.
const matches: Record<"her" | "him", Record<string, [string, string]>> = {
  her: { fresh: ["rose", "blanc"], floral: ["violette", "rose"], warm: ["rouge", "violette"], woody: ["rouge", "blanc"], sweet: ["violette", "rouge"] },
  him: { fresh: ["bleu", "vert"], floral: ["bleu", "ambre"], warm: ["ambre", "noir"], woody: ["noir", "vert"], sweet: ["ambre", "noir"] },
};

// Bottles for who it is for, ingredients for what it smells of.
function picture(question: string, option: string) {
  if (question === "gender") return <Bottle product={getProduct(option === "her" ? "violette" : "bleu")!} decorative sizes="180px" />;
  if (question === "family") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={noteImage(moods[option as Mood])} alt="" width={480} height={480} />;
  }
  return null;
}

export function Finder() {
  const { locale, t } = useI18n();
  const f = t.finder;
  const [answers, setAnswers] = useState<string[]>([]);
  const step = answers.length;
  const done = step >= f.questions.length;
  const media = useRef<HTMLDivElement>(null);

  // The answer arrives the way every fragrance here does: with a burst.
  useEffect(() => {
    if (!done || !media.current) return;
    const color = getProduct(media.current.dataset.slug!)!.hex.glow;
    media.current.closest(".finder-page")?.scrollIntoView({ block: "start" });
    tintPage(color);
    const timer = window.setTimeout(() => burstFrom(media.current, color, 0.9), 350);
    return () => clearTimeout(timer);
  }, [done]);

  if (done) {
    const gender = answers[0] === "him" ? "him" : "her";
    const pair = matches[gender][answers[2]] ?? matches[gender].floral;
    const main = getProduct(pair[0]) as Product;
    const extra = getProduct(pair[1]);
    const moment = answers[1] as "day" | "night" | "always";
    return (
      <div className="finder-result" style={{ "--glow": main.hex.glow, "--accent": main.hex.accent } as React.CSSProperties}>
        <div className="finder-result-media" ref={media} data-slug={main.slug}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="finder-splash" src={splashImage(main.slug, 800)} alt="" width={800} height={578} decoding="async" />
          <Bottle product={main} eager className="shine-auto" sizes="(max-width: 700px) 60vw, 26vw" />
        </div>
        <div className="finder-result-body">
          <p className="eyebrow">{f.resultEyebrow}</p>
          <h2 className="pdp-name">
            <ProductName name={main.name[locale]} />
          </h2>
          <p className="pdp-character">{main.character[locale]}</p>
          <p className="lead">
            {main.description[locale]} {f[moment]}
          </p>
          <div className="hero-ctas">
            <Link href={href(locale, `/shop/${main.slug}`)} className="button">
              {f.shop} <Icon name="arrow" />
            </Link>
            <button type="button" className="button button-ghost" onClick={() => setAnswers([])}>
              {f.restart}
            </button>
          </div>
          {extra && (
            <Link href={href(locale, `/shop/${extra.slug}`)} className="finder-extra" style={{ "--glow": extra.hex.glow } as React.CSSProperties}>
              <span className="finder-extra-media bottle-glow">
                <Bottle product={extra} sizes="80px" />
              </span>
              <span>
                <span className="muted small">{f.also}</span>
                <strong>{extra.name[locale]}</strong>
                <span className="muted small">
                  {extra.character[locale]}
                  {!extra.available && ` · ${t.common.comingSoon}`}
                </span>
              </span>
            </Link>
          )}
        </div>
      </div>
    );
  }

  const q = f.questions[step];
  return (
    <div className="finder-quiz" key={step}>
      <div className="finder-progress" aria-hidden="true">
        {f.questions.map((_, i) => (
          <span key={i} className={i <= step ? "is-on" : undefined} />
        ))}
      </div>
      <p className="eyebrow">{fill(f.step, { n: String(step + 1), total: String(f.questions.length) })}</p>
      <h2>{q.q}</h2>
      <div className={`finder-options${q.options.length > 3 ? " is-many" : ""}`}>
        {q.options.map((o) => (
          <button key={o.id} type="button" className="finder-option" onClick={() => setAnswers([...answers, o.id])}>
            <span className="finder-picture">{picture(q.id, o.id) ?? <Icon name={o.icon as IconName} />}</span>
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      {step > 0 && (
        <button type="button" className="text-link" onClick={() => setAnswers(answers.slice(0, -1))}>
          ← {f.back}
        </button>
      )}
    </div>
  );
}
