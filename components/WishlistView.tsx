"use client";

import Link from "next/link";
import { href } from "@/lib/format";
import { getProduct, type Product } from "@/lib/products";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";
import { ProductCard } from "./ProductCard";
import { Suggestions } from "./Suggestions";
import { useWishlist } from "./WishlistProvider";

export function WishlistView() {
  const { locale, t } = useI18n();
  const { slugs, ready } = useWishlist();
  if (!ready) return null;
  const items = slugs.map(getProduct).filter(Boolean) as Product[];
  if (!items.length) {
    return (
      <>
      <div className="empty-state">
        <Icon name="heart" className="empty-icon" />
        <p>{t.wishlist.empty}</p>
        <Link href={href(locale, "/shop")} className="button">
          {t.common.shopNow}
        </Link>
      </div>
      <Suggestions />
      </>
    );
  }
  return (
    <div className="product-grid">
      {items.map((p) => (
        <ProductCard key={p.slug} product={p} locale={locale} t={t} />
      ))}
    </div>
  );
}
