import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { ShopView } from "@/components/ShopView";
import { PageHero } from "@/components/PageHero";
import { getDictionary, isLocale } from "@/lib/i18n";
import { products } from "@/lib/products";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return { title: t.shop.title, description: t.shop.text, alternates: { canonical: `/${lang}/shop` } };
}

export default async function Shop({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <>
      <PageHero slug="violette" title={t.shop.title} text={t.shop.text} compact />
      <div className="container page" data-calm>
      <ShopView
        items={products.map((p) => ({
          slug: p.slug,
          gender: p.gender,
          available: p.available,
          moods: p.moods,
          card: <ProductCard product={p} locale={lang} t={t} />,
        }))}
      />
      </div>
    </>
  );
}
