"use client";

import { products } from "@/lib/products";
import { useI18n } from "./I18nProvider";
import { ProductCard } from "./ProductCard";

// Somewhere to go from an empty bag or wishlist.
export function Suggestions() {
  const { locale, t } = useI18n();
  return (
    <section className="suggestions">
      <h2 className="group-title">{t.product.related}</h2>
      <div className="product-grid is-row">
        {products
          .filter((p) => p.available)
          .slice(0, 3)
          .map((p) => (
            <ProductCard key={p.slug} product={p} locale={locale} t={t} />
          ))}
      </div>
    </section>
  );
}
