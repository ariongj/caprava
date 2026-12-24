"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { href } from "@/lib/format";
import { moods, noteImage, type Gender, type Mood } from "@/lib/products";
import { useI18n } from "./I18nProvider";

type Item = { slug: string; gender: Gender; available: boolean; moods: Mood[]; card: React.ReactNode };

function FromUrl({ items }: { items: Item[] }) {
  const f = useSearchParams().get("for");
  return <View items={items} gender={f === "her" || f === "him" ? f : undefined} />;
}

function View({ items, gender }: { items: Item[]; gender?: Gender }) {
  const { locale, t } = useI18n();
  const [mood, setMood] = useState<Mood | null>(null);
  const list = items.filter((p) => (!gender || p.gender === gender) && (!mood || p.moods.includes(mood)));
  const available = list.filter((p) => p.available);
  const upcoming = list.filter((p) => !p.available);
  const tabs = [
    { key: undefined, label: t.common.all },
    { key: "her", label: t.common.forHer },
    { key: "him", label: t.common.forHim },
  ];
  return (
    <>
      <div className="shop-filters">
        <nav className="tabs" aria-label={t.shop.title}>
          {tabs.map((tab) => (
            <Link
              key={tab.label}
              href={href(locale, tab.key ? `/shop?for=${tab.key}` : "/shop")}
              scroll={false}
              className={tab.key === gender ? "is-active" : undefined}
              aria-current={tab.key === gender ? "page" : undefined}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        <div className="mood-filter" role="group" aria-label={t.shop.scent}>
          {(Object.keys(moods) as Mood[]).map((m) => (
            <button key={m} type="button" className={m === mood ? "is-on" : undefined} aria-pressed={m === mood} onClick={() => setMood(m === mood ? null : m)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={noteImage(moods[m], 240)} alt="" width={240} height={240} />
              {t.shop.moods[m]}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 && (
        <div className="empty-state">
          <p>{t.shop.none}</p>
          <button type="button" className="button button-ghost" onClick={() => setMood(null)}>
            {t.shop.clear}
          </button>
        </div>
      )}

      {available.length > 0 && (
        <div className="product-grid">
          {available.map((p) => (
            <div key={p.slug}>{p.card}</div>
          ))}
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="shop-upcoming">
          <h2 className="group-title">{t.shop.upcoming}</h2>
          <p className="muted group-text">{t.shop.upcomingText}</p>
          <div className="product-grid is-wide">{upcoming.map((p) => <div key={p.slug}>{p.card}</div>)}</div>
        </div>
      )}
    </>
  );
}

// Filters by ?for=her|him in the browser, so the page also works as a static file.
export function ShopView({ items }: { items: Item[] }) {
  return (
    <Suspense fallback={<View items={items} />}>
      <FromUrl items={items} />
    </Suspense>
  );
}
