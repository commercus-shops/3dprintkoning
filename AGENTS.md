# Instructions for AI agents

This is a webshop on the Commercus platform, built with Astro: a static site, served from a bucket.
Products come from the Commercus storefront API when the site is built, and are refreshed from it in
the browser; prices, stock and the cart are live there too. The API is on the shop's own domain, at
`/api/v1/storefront`, and knows the shop by that domain: there is no key. Every push to `main`
builds the site and puts it live; so does Commercus, shortly after the owner changes the catalogue,
and a build every hour.

## How the shop works

- **`src/shop.config.ts`**: the shop's name, tagline and the like. The shop's address, `SITE_URL`,
  comes from the environment (`.env` locally, the repository's variables in CI).
- **`npm run dev`** passes `/api` on to the shop (`COMMERCUS_SHOP_URL`, else `SITE_URL`) through the
  `commercus()` integration in `astro.config.mjs`, so the site talks to the API same-origin, as live.
- **Products** are pages made at build time from the API (`src/pages/producten/[slug].astro`, from
  `src/lib/catalog.ts`). Never write product pages or prices by hand: the owner adds products in the
  Commercus admin, and the next build shows them.
- **Until that build**, the islands show the change already: `ProductGrid` refreshes every product
  list, `ProductView` refreshes a product page (or says the product is no longer for sale), and
  `NotBuiltYet` on the 404 page shows a product or category that has no page yet. Keep product lists
  and product pages on these islands, so the shop never shows a stale catalogue.
- **Islands** (`src/islands/`, Preact) are the parts that run in the browser: the cart count, the
  product lists and pages, the choice of variant with its live price and stock, the cart page, the
  thank-you page.
- **Look**: `src/styles/shop.css`. Change the tokens at the top first (colours, font, radius).
- **Frame of every page**: `src/layouts/Base.astro`.

## Always

- Talk to the API only through `@commercus/storefront` (`src/lib/storefront.ts` in the browser,
  `src/lib/catalog.ts` at build time). Write no `fetch` of your own against it, and never point the
  browser at another domain's API: it is only reachable on the shop's own.
- Checkout ALWAYS goes through `checkout()` from the library: a redirect to the platform's hosted
  checkout. Never build a payment, address or customer-details form.
- Never hardcode prices or stock: they come from the API.
- Test locally with `npm run dev` before you commit; `npm run build` must succeed.
- Keep texts in Dutch, unless the shop owner asks otherwise.

## Never

- No secrets, tokens or passwords in the repository. The site needs none: the shop is its domain.
- No trackers or external scripts without weighing the cookie banner (`docs/regels.md`).
- Do not change `.github/workflows/` or `.forgejo/workflows/` unless the shop owner explicitly asks
  for it.

## Useful

- API and library: `docs/api.md`.
- Example tasks: `prompts/`.
- Deploying = commit and push to `main`.
