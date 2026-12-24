"use client";

import { burstFrom } from "@/lib/burst";
import { sizes } from "@/lib/config";
import { fill } from "@/lib/i18n";
import { getProduct } from "@/lib/products";
import { useCart } from "./CartProvider";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

// Puts the small size in the bag straight from a card.
export function QuickAdd({ slug }: { slug: string }) {
  const { locale, t } = useI18n();
  const { add } = useCart();
  const ml = sizes[0].ml;
  const label = fill(t.common.quickAdd, { ml: String(ml) });
  return (
    <button
      type="button"
      className="quick-add"
      aria-label={`${label}: ${getProduct(slug)?.name[locale]}`}
      onClick={(e) => {
        // Cards are links; this button must not open the product.
        e.preventDefault();
        e.stopPropagation();
        burstFrom(e.currentTarget.closest(".product-card")?.querySelector(".product-card-media") ?? e.currentTarget, getProduct(slug)?.hex.glow ?? "#d8bf8a", 0.6);
        add(slug, ml, 1, 420);
      }}
    >
      <Icon name="bag" /> {label}
    </button>
  );
}
