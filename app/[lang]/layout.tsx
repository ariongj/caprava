import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { I18nProvider } from "@/components/I18nProvider";
import { Reveal } from "@/components/Reveal";
import { ScentMist } from "@/components/ScentMist";
import { WishlistProvider } from "@/components/WishlistProvider";
import { asset } from "@/lib/asset";
import { site } from "@/lib/config";
import { getDictionary, isLocale, locales } from "@/lib/i18n";
import "../globals.css";
import "../sections.css";

// Open-licensed fonts bundled in app/fonts, so builds need no outside service.
const display = localFont({ src: "../fonts/sora-latin-wght-normal.woff2", weight: "100 800", variable: "--font-display", display: "swap" });
const body = localFont({ src: "../fonts/inter-latin-wght-normal.woff2", weight: "100 900", variable: "--font-body", display: "swap" });
const serif = localFont({ src: "../fonts/cormorant-garamond-latin-400-italic.woff2", weight: "400", style: "italic", variable: "--font-serif", display: "swap" });
// The logo and the lettering on the bottles.
const logo = localFont({ src: "../fonts/italiana-latin-400-normal.woff2", weight: "400", variable: "--font-logo", display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    // Asset paths already carry the base path, so only the origin is needed.
    metadataBase: new URL(new URL(site.url).origin),
    title: { default: t.meta.title, template: `%s · ${site.name}` },
    description: t.meta.description,
    alternates: { canonical: `/${lang}`, languages: { sq: "/sq", en: "/en" } },
    openGraph: { type: "website", siteName: site.name, title: t.meta.title, description: t.meta.description, locale: lang === "sq" ? "sq_AL" : "en_GB", images: [{ url: asset("/collection-og.jpg"), width: 1200, height: 630 }] },
  };
}

export const viewport: Viewport = { themeColor: "#050505", colorScheme: "dark" };

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html lang={lang} className={`${display.variable} ${body.variable} ${serif.variable} ${logo.variable}`}>
      <body>
        <I18nProvider locale={lang} t={t}>
          <CartProvider>
            <WishlistProvider>
              <a href="#main" className="skip-link">
                {t.nav.skip}
              </a>
              <Header />
              <main id="main">{children}</main>
              <Footer locale={lang} t={t} />
              <CartDrawer />
              <ScentMist />
              <Reveal />
            </WishlistProvider>
          </CartProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
