import Link from "next/link";
import { sizes } from "@/lib/config";
import { formatPrice, href } from "@/lib/format";
import type { Dictionary, Locale } from "@/lib/i18n";
import { noteImage, notes, splashImage, type Product } from "@/lib/products";
import { Bottle } from "./Bottle";
import { QuickAdd } from "./QuickAdd";
import { WishButton } from "./WishButton";
import { ProductName } from "./Wordmark";

export function ProductCard({ product, locale, t }: { product: Product; locale: Locale; t: Dictionary }) {
  const main = [product.notes.top[0], product.notes.middle[0], product.notes.base[0]];
  return (
    <Link
      href={href(locale, `/shop/${product.slug}`)}
      className={`product-card${product.available ? "" : " is-upcoming"}`}
      style={{ "--accent": product.hex.accent, "--glow": product.hex.glow } as React.CSSProperties}
    >
      <div className="product-card-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="product-card-splash" src={splashImage(product.slug, 800)} alt="" width={800} height={578} loading="lazy" decoding="async" />
        <Bottle product={product} className="product-card-bottle" />
        {!product.available && <span className="badge">{t.common.comingSoon}</span>}
        <WishButton slug={product.slug} className="on-media" />
        {product.available && <QuickAdd slug={product.slug} />}
      </div>
      <div className="product-card-body">
        <div>
          <h3>
            <ProductName name={product.name[locale]} />
          </h3>
          <p className="product-card-character">{product.character[locale]}</p>
          <p className="product-card-price">
            {product.available ? `${t.common.from} ${formatPrice(sizes[0].price, locale)}` : t.common.comingSoon}
          </p>
        </div>
        <span className="product-card-notes" title={main.map((k) => notes[k].name[locale]).join(", ")}>
          {main.map((k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={noteImage(k, 240)} alt={notes[k].name[locale]} width={240} height={240} loading="lazy" decoding="async" />
          ))}
        </span>
      </div>
    </Link>
  );
}
