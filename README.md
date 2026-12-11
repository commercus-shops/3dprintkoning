# Commercus storefront template

A webshop on [Commercus](https://commercus.nl), the platform for small makers: an
[Astro](https://astro.build) site that is built to static files and served from any S3-style bucket.
Fork it, make it yours, and sell.

- Products, categories and images come from the Commercus storefront API when the site is built.
- Prices, stock and the cart are live in the browser, with
  [`@commercus/storefront`](https://github.com/commercus/storefront).
- The API is on your shop's own domain, at `/api/v1/storefront`: Commercus serves the site and the
  API together and knows your shop by its domain. There is no key to configure.
- Paying, the address and shipping happen on Commercus' hosted checkout (iDEAL and more through your
  own Mollie account): your site never touches personal or payment details.
- Order confirmations, invoices and shipping mails come from the platform.

## Your shop

1. Use this template ("Use this template" on GitHub, or a fork on your Forgejo).
2. Copy `.env.example` to `.env` and set `SITE_URL` to your shop's address (`https://` and its
   domain).
3. `npm install`, then `npm run dev`: your shop on <http://localhost:4321>, cart and all. The dev
   server passes `/api` on to your shop's domain, so the site talks to the API as it will live. To
   try against another shop, a staging preview or a Commercus backend on your own machine, set
   `COMMERCUS_SHOP_URL` (see `.env.example`).
4. Change `src/shop.config.ts` and `src/styles/shop.css` to your own name and look.
5. Set the repository's variables and secrets (`SITE_URL`, `S3_BUCKET` and the bucket's key; the
   comments at the top of the deploy workflow list them), then push: the site is built and deployed
   to your bucket on every push, every hour, and when Commercus starts the workflow after a change
   in the catalogue. Until then the pages refresh themselves in the browser: a new, changed or
   removed product shows at once.
   On GitHub that is `.github/workflows/deploy.yml`, on Forgejo `.forgejo/workflows/deploy.yml`.

In the Commercus admin, set your shop's thank-you page to `https://<your domain>/bedankt/`.

The site must be served from the shop's domain, through Commercus: that is where `/api` answers.
A build before the domain answers (a new shop whose DNS is not in place yet) has no product pages;
the pages fill in from the API in the browser, and the next build has them all.

## Working with an AI agent

The agent reads `AGENTS.md`; `prompts/` has example tasks. The rules there keep the shop safe: the
library for everything that touches the API, the hosted checkout for paying, no prices in code.

MIT licensed.
