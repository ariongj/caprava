import { site } from "@/lib/config";
import { labelSvg } from "@/lib/label";
import { BOTTLE_FRAME, bottleImage, type Product } from "@/lib/products";

// A rendered bottle with the brand name lettered on the glass. A streak of
// light can sweep across it, masked to the bottle's own shape.
export function Bottle({
  product,
  ml = 75,
  className,
  eager = false,
  decorative = false,
  sizes = "(max-width: 700px) 45vw, 22vw",
}: {
  product: Pick<Product, "slug" | "name">;
  ml?: number;
  className?: string;
  eager?: boolean;
  decorative?: boolean;
  sizes?: string;
}) {
  const src = bottleImage(product.slug, ml);
  return (
    <span className={`bottle${className ? ` ${className}` : ""}`} style={{ "--cut": `url(${bottleImage(product.slug, ml, 440)})` } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        srcSet={`${bottleImage(product.slug, ml, 440)} 440w, ${src} 880w`}
        sizes={sizes}
        alt={decorative ? "" : `${site.name} ${product.name.en} ${ml} ML`}
        width={BOTTLE_FRAME.width}
        height={BOTTLE_FRAME.height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="bottle-photo"
      />
      <span className="bottle-label-wrap" dangerouslySetInnerHTML={{ __html: labelSvg(product.name.en, ml) }} />
    </span>
  );
}
