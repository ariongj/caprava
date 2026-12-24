import { asset } from "./asset";
import type { Locale } from "./i18n";

type T = Record<Locale, string>;

export type NoteKey =
  | "bergamot"
  | "raspberry"
  | "cardamom"
  | "nutmeg"
  | "saffron"
  | "jasmine"
  | "rose"
  | "orangeBlossom"
  | "neroli"
  | "lavender"
  | "vanilla"
  | "tonka"
  | "labdanum"
  | "cedarwood"
  | "sandalwood"
  | "cashmeran"
  | "vetiver"
  | "ambroxan"
  | "ambrettolide";

export type Tier = "top" | "middle" | "base";

// The ingredients the collection is composed from.
export const notes: Record<NoteKey, { tier: Tier; family: T; name: T; trait: T }> = {
  bergamot: { tier: "top", family: { sq: "Citrus", en: "Citrus" }, name: { sq: "Bergamot", en: "Bergamot" }, trait: { sq: "Freski", en: "Freshness" } },
  raspberry: { tier: "top", family: { sq: "Fruta", en: "Fruit" }, name: { sq: "Mjedër", en: "Raspberry" }, trait: { sq: "Frutore", en: "Fruity" } },
  cardamom: { tier: "top", family: { sq: "Erëzore", en: "Spice" }, name: { sq: "Kardamom", en: "Cardamom" }, trait: { sq: "Pikant", en: "Piquant" } },
  nutmeg: { tier: "top", family: { sq: "Erëzore", en: "Spice" }, name: { sq: "Arrëmyshk", en: "Nutmeg" }, trait: { sq: "Ngrohtësi", en: "Warmth" } },
  saffron: { tier: "top", family: { sq: "Erëzore", en: "Spice" }, name: { sq: "Shafran", en: "Saffron" }, trait: { sq: "I sofistikuar", en: "Sophisticated" } },
  jasmine: { tier: "middle", family: { sq: "Lule", en: "Floral" }, name: { sq: "Jasemin", en: "Jasmine" }, trait: { sq: "Sensual", en: "Sensual" } },
  rose: { tier: "middle", family: { sq: "Lule", en: "Floral" }, name: { sq: "Trëndafil", en: "Rose" }, trait: { sq: "Romantike", en: "Romantic" } },
  orangeBlossom: { tier: "middle", family: { sq: "Lule", en: "Floral" }, name: { sq: "Lule portokalli", en: "Orange blossom" }, trait: { sq: "E ëmbël", en: "Sweet" } },
  neroli: { tier: "middle", family: { sq: "Lule", en: "Floral" }, name: { sq: "Neroli", en: "Neroli" }, trait: { sq: "Freski", en: "Freshness" } },
  lavender: { tier: "middle", family: { sq: "Lule", en: "Floral" }, name: { sq: "Livando", en: "Lavender" }, trait: { sq: "Qetësues", en: "Calming" } },
  vanilla: { tier: "base", family: { sq: "Gourmand", en: "Gourmand" }, name: { sq: "Vanilje", en: "Vanilla" }, trait: { sq: "Kremoze", en: "Creamy" } },
  tonka: { tier: "base", family: { sq: "Gourmand", en: "Gourmand" }, name: { sq: "Fasule tonka", en: "Tonka bean" }, trait: { sq: "Bajamesore", en: "Almond-like" } },
  labdanum: { tier: "base", family: { sq: "Balsamike", en: "Balsamic" }, name: { sq: "Labdanum", en: "Labdanum" }, trait: { sq: "Rrëshinore", en: "Resinous" } },
  cedarwood: { tier: "base", family: { sq: "Drurore", en: "Woody" }, name: { sq: "Kedër", en: "Cedarwood" }, trait: { sq: "I thatë", en: "Dry" } },
  sandalwood: { tier: "base", family: { sq: "Drurore", en: "Woody" }, name: { sq: "Sandal", en: "Sandalwood" }, trait: { sq: "Kremoz", en: "Creamy" } },
  cashmeran: { tier: "base", family: { sq: "Drurore", en: "Woody" }, name: { sq: "Cashmeran", en: "Cashmeran" }, trait: { sq: "Druror", en: "Woody" } },
  vetiver: { tier: "base", family: { sq: "Drurore", en: "Woody" }, name: { sq: "Vetiver", en: "Vetiver" }, trait: { sq: "Tokësor", en: "Earthy" } },
  ambroxan: { tier: "base", family: { sq: "Amberike", en: "Amber" }, name: { sq: "Ambroxan", en: "Ambroxan" }, trait: { sq: "Amberik", en: "Ambery" } },
  ambrettolide: { tier: "base", family: { sq: "Musk", en: "Musk" }, name: { sq: "Ambrettolide", en: "Ambrettolide" }, trait: { sq: "E pastër", en: "Clean" } },
};

export type Gender = "her" | "him";

// What a fragrance mainly smells of. The shop filters by these, and the
// pictures are the ones the finder shows for each.
export const moods = { fresh: "bergamot", floral: "jasmine", warm: "saffron", woody: "cedarwood", sweet: "vanilla" } as const satisfies Record<string, NoteKey>;
export type Mood = keyof typeof moods;

export type Product = {
  // Also the name of the bottle images in public/bottles.
  slug: string;
  name: T;
  gender: Gender;
  // false shows "coming soon" and a notify-me form instead of the buy button.
  available: boolean;
  moods: Mood[];
  color: T;
  character: T;
  // Mist and glow colour, and the accent used for text around the product.
  hex: { glow: string; accent: string };
  tagline: T;
  description: T;
  notes: { top: NoteKey[]; middle: NoteKey[]; base: NoteKey[] };
};

export const products: Product[] = [
  {
    slug: "noir",
    name: { en: "Noir", sq: "Noir" },
    gender: "him",
    available: true,
    moods: ["woody", "warm"],
    color: { en: "Black", sq: "E zezë" },
    character: { en: "Quiet and deep", sq: "E qetë dhe e thellë" },
    hex: { glow: "#8d7f74", accent: "#d3b98c" },
    tagline: { en: "The last one to leave the room.", sq: "E fundit që del nga dhoma." },
    description: {
      en: "Cardamom and saffron open warm and dry. Lavender keeps the middle clean, then cedarwood, vetiver and labdanum settle in and stay close to the skin until late.",
      sq: "Kardamomi dhe shafrani hapen ngrohtë dhe thatë. Livandoja e mban mesin të pastër, pastaj kedri, vetiveri dhe labdanumi ulen dhe qëndrojnë pranë lëkurës deri vonë.",
    },
    notes: { top: ["cardamom", "saffron", "bergamot"], middle: ["lavender", "neroli"], base: ["cedarwood", "vetiver", "labdanum", "ambroxan"] },
  },
  {
    slug: "violette",
    name: { en: "Violette", sq: "Violette" },
    gender: "her",
    available: true,
    moods: ["floral", "sweet"],
    color: { en: "Violet", sq: "Vjollcë" },
    character: { en: "Soft and sure", sq: "E butë dhe e sigurt" },
    hex: { glow: "#a083e0", accent: "#c3aef0" },
    tagline: { en: "Flowers, after dark.", sq: "Lule, pasi bie nata." },
    description: {
      en: "Raspberry and bergamot give way to jasmine and rose in full bloom. Vanilla and sandalwood round it off, creamy without turning sugary.",
      sq: "Mjedra dhe bergamoti ua lënë vendin jaseminit dhe trëndafilit në lulëzim të plotë. Vanilja dhe sandali e mbyllin, kremoze por jo e tepruar.",
    },
    notes: { top: ["raspberry", "bergamot"], middle: ["jasmine", "rose", "orangeBlossom"], base: ["vanilla", "sandalwood", "ambrettolide"] },
  },
  {
    slug: "rouge",
    name: { en: "Rouge", sq: "Rouge" },
    gender: "her",
    available: true,
    moods: ["warm", "sweet"],
    color: { en: "Red", sq: "E kuqe" },
    character: { en: "Bold and warm", sq: "E guximshme dhe e ngrohtë" },
    hex: { glow: "#e2464c", accent: "#f0898b" },
    tagline: { en: "It does not ask first.", sq: "Nuk pyet para se të hyjë." },
    description: {
      en: "Saffron and raspberry over a dark rose. The base is amber and tonka, warm enough to notice from across a table.",
      sq: "Shafran dhe mjedër mbi një trëndafil të errët. Baza është amber dhe tonka, aq e ngrohtë sa ndihet në anën tjetër të tavolinës.",
    },
    notes: { top: ["saffron", "raspberry"], middle: ["rose", "jasmine"], base: ["tonka", "ambroxan", "labdanum"] },
  },
  {
    slug: "rose",
    name: { en: "Rose", sq: "Rose" },
    gender: "her",
    available: true,
    moods: ["floral", "fresh"],
    color: { en: "Pink", sq: "Rozë" },
    character: { en: "Light and bright", sq: "E lehtë dhe e ndritshme" },
    hex: { glow: "#e98aa6", accent: "#f4b6c8" },
    tagline: { en: "A good morning, bottled.", sq: "Një mëngjes i mirë, në shishe." },
    description: {
      en: "Fresh rose petals with neroli and a little bergamot. Clean musk underneath keeps it airy all day.",
      sq: "Petale trëndafili të freskëta me neroli dhe pak bergamot. Musku i pastër poshtë e mban të ajrosur gjithë ditën.",
    },
    notes: { top: ["bergamot", "raspberry"], middle: ["rose", "neroli"], base: ["ambrettolide", "cashmeran"] },
  },
  {
    slug: "blanc",
    name: { en: "Blanc", sq: "Blanc" },
    gender: "her",
    available: false,
    moods: ["fresh", "floral"],
    color: { en: "White", sq: "E bardhë" },
    character: { en: "Clean and calm", sq: "E pastër dhe e qetë" },
    hex: { glow: "#d9cdb4", accent: "#ece2cc" },
    tagline: { en: "Fresh sheets, open window.", sq: "Çarçafë të freskët, dritare e hapur." },
    description: {
      en: "Neroli and orange blossom on a bed of white musk and sandalwood. The quietest one in the collection.",
      sq: "Neroli dhe lule portokalli mbi musk të bardhë dhe sandal. Më e qeta e koleksionit.",
    },
    notes: { top: ["bergamot"], middle: ["neroli", "orangeBlossom"], base: ["sandalwood", "ambrettolide"] },
  },
  {
    slug: "bleu",
    name: { en: "Bleu", sq: "Bleu" },
    gender: "him",
    available: true,
    moods: ["fresh", "woody"],
    color: { en: "Blue", sq: "E kaltër" },
    character: { en: "Cool and composed", sq: "E freskët dhe e përmbajtur" },
    hex: { glow: "#5b8be6", accent: "#93b5f2" },
    tagline: { en: "A clean shirt and somewhere to be.", sq: "Këmishë e pastër dhe një vend ku të presin." },
    description: {
      en: "Bright bergamot, lavender and neroli, with vetiver keeping it dry. An easy choice for work and everything after it.",
      sq: "Bergamot i ndritshëm, livando dhe neroli, me vetiver që e mban të thatë. Zgjedhje e lehtë për punë dhe për çdo gjë pas saj.",
    },
    notes: { top: ["bergamot", "cardamom"], middle: ["lavender", "neroli"], base: ["vetiver", "ambroxan", "cedarwood"] },
  },
  {
    slug: "ambre",
    name: { en: "Ambre", sq: "Ambre" },
    gender: "him",
    available: true,
    moods: ["warm", "sweet"],
    color: { en: "Amber", sq: "Qelibar" },
    character: { en: "Warm and generous", sq: "E ngrohtë dhe bujare" },
    hex: { glow: "#e08a3c", accent: "#f2b277" },
    tagline: { en: "The good seat by the fire.", sq: "Vendi i mirë pranë zjarrit." },
    description: {
      en: "Nutmeg and cardamom melt into tonka, vanilla and labdanum. Made for cold evenings and heavy coats.",
      sq: "Arrëmyshku dhe kardamomi shkrihen në tonka, vanilje dhe labdanum. Për mbrëmje të ftohta dhe pallto të rënda.",
    },
    notes: { top: ["nutmeg", "cardamom"], middle: ["orangeBlossom", "lavender"], base: ["tonka", "vanilla", "labdanum", "ambroxan"] },
  },
  {
    slug: "vert",
    name: { en: "Vert", sq: "Vert" },
    gender: "him",
    available: false,
    moods: ["fresh", "woody"],
    color: { en: "Green", sq: "E gjelbër" },
    character: { en: "Crisp and alive", sq: "E freskët dhe e gjallë" },
    hex: { glow: "#58b184", accent: "#8fd3b0" },
    tagline: { en: "Rain on warm ground.", sq: "Shi mbi tokë të ngrohtë." },
    description: {
      en: "Bergamot and neroli over vetiver and cedarwood. Earthy, green and slightly bitter in the best way.",
      sq: "Bergamot dhe neroli mbi vetiver dhe kedër. Tokësore, e gjelbër dhe pak e hidhur, në mënyrën më të mirë.",
    },
    notes: { top: ["bergamot", "nutmeg"], middle: ["neroli"], base: ["vetiver", "cedarwood", "cashmeran"] },
  },
];

// Rendered bottles (scripts/bottles). Both sizes share one frame, so 15 ML
// sits next to 75 ML at its true scale.
export const BOTTLE_FRAME = { width: 880, height: 1348 };

export function bottleImage(slug: string, ml = 75, width: 880 | 440 = 880): string {
  return asset(`/bottles/${slug}-${ml <= 15 ? 15 : 75}${width === 440 ? "-440" : ""}.webp`);
}

// A burst of the fragrance's perfume (scripts/bottles/explode.py).
export function splashImage(slug: string, width: 1600 | 800): string {
  return asset(`/splash/${slug}-${width}.webp`);
}

// An ingredient, cut out (scripts/bottles/ingredients.py).
export function noteImage(key: NoteKey, width: 480 | 240 = 480): string {
  return asset(`/notes/${key}-${width}.webp`);
}

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}
