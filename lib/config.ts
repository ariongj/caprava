// Everything a new owner changes first. The name below fills the logo, the
// lettering on the bottles, every text on the site, emails and SEO tags.

export const site = {
  name: "MAISON",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  // Orders and messages go here when the site runs without a server.
  email: "hello@example.com",
  phone: "",
  // Shown on the contact page and in the footer. Leave empty to hide.
  location: "",
  // Full links to the profiles. Leave empty to hide the icon.
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/",
  // Shown in the terms of sale.
  company: "[company name, address and registration number]",
  // Start of every order number, e.g. ORD-260101-A1B2.
  orderPrefix: "ORD",
  // Shows one line in the footer saying the brand is fictional. Set to false
  // when the store opens for real.
  concept: true,
  // When true, product buttons read "Pre-order" and a notice explains that
  // orders ship once production starts.
  preorder: false,
};

// Prices in euro, VAT included.
export const sizes = [
  { ml: 15, price: 32, label: { en: "Travel", sq: "Për udhëtim" } },
  { ml: 75, price: 120, label: { en: "Full size", sq: "E plotë" } },
] as const;

export type SizeMl = (typeof sizes)[number]["ml"];

export function priceFor(ml: number): number | undefined {
  return sizes.find((s) => s.ml === ml)?.price;
}

// Where the store ships to, and the cost in euro below the free threshold.
export const shipping = {
  freeFrom: 100,
  countries: [
    { code: "AL", name: { en: "Albania", sq: "Shqipëri" }, cost: 5 },
    { code: "AT", name: { en: "Austria", sq: "Austri" }, cost: 7 },
    { code: "FR", name: { en: "France", sq: "Francë" }, cost: 7 },
    { code: "DE", name: { en: "Germany", sq: "Gjermani" }, cost: 6 },
    { code: "IT", name: { en: "Italy", sq: "Itali" }, cost: 7 },
    { code: "XK", name: { en: "Kosovo", sq: "Kosovë" }, cost: 3 },
    { code: "NL", name: { en: "Netherlands", sq: "Holandë" }, cost: 7 },
    { code: "CH", name: { en: "Switzerland", sq: "Zvicër" }, cost: 9 },
  ],
} as const;

export type CountryCode = (typeof shipping.countries)[number]["code"];

export function shippingCost(country: string, subtotal: number): number | undefined {
  const c = shipping.countries.find((x) => x.code === country);
  if (!c) return undefined;
  return subtotal >= shipping.freeFrom ? 0 : c.cost;
}

export const maxQtyPerLine = 10;
