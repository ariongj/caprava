# Perfume store concept

A complete online store for a fragrance house, ready to take a new name. The demo brand (MAISON), its eight fragrances and all texts are fictional.

Next.js 15 and TypeScript, English (`/en`) and Albanian (`/sq`).

## Make it yours

| To change | Edit |
| --- | --- |
| **Brand name.** Fills the logo, the lettering on every bottle, all texts, emails and search results | `name` in `lib/config.ts` |
| Email, phone, address, social links, company details | `lib/config.ts` |
| Prices, sizes, shipping countries and costs, free-shipping threshold | `lib/config.ts` |
| The footer line that says the store is a concept | `concept: false` in `lib/config.ts` |
| Fragrances: names, colours, descriptions, notes, availability | `lib/products.ts` |
| Every text, in both languages | `lib/i18n.ts` |
| Terms, privacy, shipping & returns (template texts, need a lawyer) | `lib/legal.ts` |
| Colours and spacing | the first block of `app/globals.css` (the scenes below the opening are in `app/sections.css`) |
| Fonts | `app/[lang]/layout.tsx` |
| A drawn logo instead of the lettering | `Logo` in `components/Wordmark.tsx` |

If you rename or remove a fragrance, also update the pairs at the top of `components/Finder.tsx` and the order in `components/ScentMist.tsx` and `components/HeroBurst.tsx`. The two bottles in the explosion are set at the top of `components/Explosion.tsx`.

## What is in it

- **Home:** opens on a bottle standing in a splash of its own perfume; choosing a colour blasts it into the next fragrance. Scrolling then plays the explosion: a bottle shatters, turns in the air and closes again as another fragrance. Below that come two featured fragrances, the full collection, ingredients, sizes and how a fragrance is made, with a bottle that glides in and sprays now and then. All of this movement switches off for visitors who prefer reduced motion. Below it: eight colour strips that open into their fragrance, a stage where the real ingredients fly out of the chosen bottle, close-ups, and the two sizes side by side.
- **Shop and product pages:** filters for her/him and for five moods (fresh, flowers, spices, woods, vanilla), adding to the bag straight from the card, size choice that changes the picture and price, the ingredient stage, how to wear, delivery, related products. Upcoming fragrances show a "notify me" form.
- **Search, wishlist, three-question fragrance finder, FAQ.**
- **Bag and checkout:** free-shipping progress, shipping cost per country, cash on delivery, and card payment through Stripe once a key is set. The server recalculates every price.
- **About, partnerships, contact and legal pages.**
- Search-engine data, sitemap, link preview image, mobile layouts.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

`npm run build && npm start` runs the production build. `npm run typecheck` checks types.

## Put it online

**Vercel or any Node.js host (takes real orders).** Import the repository at <https://vercel.com/new>, add the variables below, deploy.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address, for search engines and Stripe redirects |
| `RESEND_API_KEY`, `NOTIFY_EMAIL_TO`, `NOTIFY_EMAIL_FROM` | Emails each order and message to you, and a confirmation to the customer ([Resend](https://resend.com)) |
| `NOTIFY_WEBHOOK_URL` | Sends each order and message as JSON to Zapier, Make, Slack and similar |
| `STRIPE_SECRET_KEY` | Turns on card payment |
| `STRIPE_WEBHOOK_SECRET` | Confirms paid orders. Point a Stripe webhook for `checkout.session.completed` at `/api/stripe/webhook` |

Set up email or the webhook before opening. Until then orders are only written to the server log.

**Static files (demo, GitHub Pages).** `npm run export:static` writes the site to `out/`. There is no server there, so an order or message opens the visitor's email app, filled in and addressed to the email in `lib/config.ts`.

## The bottles

The bottles are original 3D models, not photographs. `scripts/bottles/render.py` builds and renders them with Blender; the commands are at the top of the file. To add a fragrance, add a colour there, render it, run `scripts/bottles/export.py`, and add the fragrance to `lib/products.ts` with the same name.

The splashes and the explosion come from `scripts/bottles/explode.py` (also described at the top of the file). A new fragrance needs its own splash; changing the two bottles in the explosion means rendering its 99 frames again, which takes an hour or two on an ordinary computer.

The ingredients come from `scripts/bottles/ingredients.py`, one model per note. A new note needs a model there, or any transparent square picture saved as `public/notes/<key>-480.webp` and `-240.webp`.

The glass is rendered blank and the lettering is drawn on top by `lib/label.ts`, so a new brand name needs no new renders.

## Before opening a real store

- Put in the real name, email and company details, and set `concept` to `false`.
- Replace the demo fragrances, notes, prices, shipping costs and delivery times with real ones.
- Have the legal pages reviewed and remove the notice on them (`legal.draft` in `lib/i18n.ts`).
- Set up order emails and place a test order.
