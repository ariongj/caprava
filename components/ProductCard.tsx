import Link from "next/link";
import { sizes } from "@/lib/config";
import { formatPrice, href } from "@/lib/format";
import type { Dictionary, Locale } from "@/lib/i18n";
import { splashImage, type Product } from "@/lib/products";
import { Bottle } from "./Bottle";
import { WishButton } from "./WishButton";
import { ProductName } from "./Wordmark";

export function ProductCard({ product, locale, t }: { product: Product; locale: Locale; t: Dictionary }) {
  return (
    <Link
      href={href(locale, `/shop/${product.slug}`)}
      className={`product-card${product.available ? "" : " is-upcoming"}`}
      style={{ "--accent": product.hex.accent, "--splash": `url(${splashImage(product.slug, 800)})` } as React.CSSProperties}
    >
      <div className="product-card-media bottle-glow">
        <Bottle product={product} className="product-card-bottle" />
        {!product.available && <span className="badge">{t.common.comingSoon}</span>}
        <WishButton slug={product.slug} className="on-media" />
      </div>
      <div className="product-card-body">
        <p className="product-card-meta">
          {product.gender === "her" ? t.common.forHer : t.common.forHim} · {product.color[locale]}
        </p>
        <h3>
          <ProductName name={product.name[locale]} />
        </h3>
        <p className="product-card-character">{product.character[locale]}</p>
        <p className="product-card-price">
          {product.available ? `${t.common.from} ${formatPrice(sizes[0].price, locale)}` : t.common.comingSoon}
        </p>
      </div>
    </Link>
  );
}
