import type { Dictionary, Locale } from "@/lib/i18n";
import { noteImage, notes, type NoteKey, type Product } from "@/lib/products";

// One ingredient from each stage, next to the price: what it opens with, its
// heart, and what stays.
export function KeyNotes({ product, locale, t }: { product: Product; locale: Locale; t: Dictionary }) {
  return (
    <ul className="key-notes">
      {(["top", "middle", "base"] as const).map((tier) => {
        const key: NoteKey = product.notes[tier][0];
        return (
          <li key={tier}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={noteImage(key, 240)} alt="" width={240} height={240} decoding="async" />
            <strong>{notes[key].name[locale]}</strong>
            <span>{t.dna[tier].title}</span>
          </li>
        );
      })}
    </ul>
  );
}
