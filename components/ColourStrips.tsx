"use client";

import Link from "next/link";
import { useState } from "react";
import { tintPage } from "@/lib/burst";
import { sizes } from "@/lib/config";
import { formatPrice, href } from "@/lib/format";
import { products, splashImage } from "@/lib/products";
import { Bottle } from "./Bottle";
import { useI18n } from "./I18nProvider";

// The collection as eight strips of colour. With a mouse the one under the
// pointer opens; on touch screens they are cards to swipe through.
export function ColourStrips() {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(2);
  const show = (i: number) => {
    if (i === open) return;
    setOpen(i);
    tintPage(products[i].hex.glow);
  };
  return (
    <div className="strips">
      {products.map((p, i) => (
        <Link
          key={p.slug}
          href={href(locale, `/shop/${p.slug}`)}
          className={`strip${i === open ? " is-open" : ""}`}
          style={{ "--glow": p.hex.glow, "--accent": p.hex.accent } as React.CSSProperties}
          onPointerEnter={(e) => e.pointerType === "mouse" && show(i)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(i)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="strip-splash" src={splashImage(p.slug, 800)} alt="" width={800} height={578} loading="lazy" decoding="async" />
          <span className="strip-bottle">
            <Bottle product={p} decorative sizes="(max-width: 900px) 52vw, 300px" />
          </span>
          <span className="strip-side" aria-hidden="true">
            {p.name[locale]}
          </span>
          <span className="strip-info">
            <span className="strip-meta">
              {p.gender === "her" ? t.common.forHer : t.common.forHim} · {p.color[locale]}
            </span>
            <strong className="strip-name">{p.name[locale]}</strong>
            <em>{p.tagline[locale]}</em>
            <span className="strip-price">{p.available ? `${t.common.from} ${formatPrice(sizes[0].price, locale)}` : t.common.comingSoon}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
