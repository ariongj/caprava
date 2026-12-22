"use client";

import { useState } from "react";
import { burstFrom } from "@/lib/burst";
import { site, sizes } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { getProduct } from "@/lib/products";
import { useCart } from "./CartProvider";
import { useI18n } from "./I18nProvider";

export function AddToCart({ slug }: { slug: string }) {
  const { locale, t } = useI18n();
  const { add } = useCart();
  const [ml, setMl] = useState<number>(sizes[1].ml);
  const selected = sizes.find((s) => s.ml === ml)!;

  return (
    <div className="add-to-cart" id="add-to-cart" data-ml={ml}>
      <p className="field-label">{t.common.size}</p>
      <div className="size-options" role="radiogroup" aria-label={t.common.size}>
        {sizes.map((s) => (
          <button
            key={s.ml}
            role="radio"
            aria-checked={s.ml === ml}
            className={`size-option${s.ml === ml ? " is-selected" : ""}`}
            onClick={() => setMl(s.ml)}
          >
            <span className="size-ml">{s.ml} ML</span>
            <span className="size-label">{s.label[locale]}</span>
            <span className="size-price">{formatPrice(s.price, locale)}</span>
            <span className="size-sprays">{fill(t.product.sprays, { n: String(s.ml * 10) })}</span>
          </button>
        ))}
      </div>
      <button className="button button-full button-large" onClick={(e) => {
        const bottle = document.querySelector(".pdp-size.is-shown");
        const inView = bottle && bottle.getBoundingClientRect().bottom > 120;
        burstFrom(inView ? bottle : e.currentTarget, getProduct(slug)?.hex.glow ?? "#d8bf8a", 0.9);
        add(slug, ml, 1, 420);
      }}>
        {site.preorder ? t.common.preorder : t.common.addToCart} — {formatPrice(selected.price, locale)}
      </button>
      <p className="muted small">{site.preorder ? t.preorderNotice : t.common.vatIncluded}</p>
    </div>
  );
}
