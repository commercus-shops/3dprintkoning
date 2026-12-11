# 3D Print Koning

The webshop of [3D Print Koning](https://3dprintkoning.eu), and the reference shop of Commercus: a
fork of [commercus/storefront-template](https://github.com/commercus/storefront-template), deployed
to the Garage bucket `3dprintkoning.eu` by `.github/workflows/deploy.yml`.

Updates from the template: `git pull https://github.com/commercus/storefront-template.git main`.

## About the template


A webshop on [Commercus](https://commercus.nl), the platform for small makers: an
[Astro](https://astro.build) site that is built to static files, which Commercus publishes and
serves on your shop's domain. Fork it, make it yours, and sell.

- Products, categories and images come from the Commercus storefront API when the site is built.
- Prices, stock and the cart are live in the browser, with
  [`@commercus/storefront`](https://github.com/commercus/storefront).
- The API is on your shop's own domain, at `/api/v1/storefront`: Commercus serves the site and the
  API together and knows your shop by its domain. There is no key to configure.
- Paying, the address and shipping happen on Commercus' hosted checkout (iDEAL and more through your
  own Mollie account): your site never touches personal or payment details.
- Order confirmations, invoices and shipping mails come from the platform.

## Your shop

1. Commercus' provisioning makes the shop's repository from this template on GitHub, and records
   it: Commercus publishes only from that repository.
2. Copy `.env.example` to `.env` and set `SITE_URL` to your shop's address (`https://` and its
   domain).
3. `npm install`, then `npm run dev`: your shop on <http://localhost:4321>, cart and all. The dev
   server passes `/api` on to your shop's domain, so the site talks to the API as it will live. To
   try against another shop, a staging preview or a Commercus backend on your own machine, set
   `COMMERCUS_SHOP_URL` (see `.env.example`).
4. Change `src/shop.config.ts` and `src/styles/shop.css` to your own name and look.
5. Push to `main`: `.github/workflows/deploy.yml` builds the site and publishes it to Commercus,
   which puts it live on your domain. That also happens when Commercus asks for a rebuild after a
   change in the catalogue, and once a day. Until then the pages refresh themselves in the browser:
   a new, changed or removed product shows at once. Pull requests are only built.

In the Commercus admin, set your shop's thank-you page to `https://<your domain>/bedankt/`.

The site must be served from the shop's domain, through Commercus: that is where `/api` answers.
A build before the domain answers (a new shop whose DNS is not in place yet) has no product pages;
the pages fill in from the API in the browser, and the next build has them all.

## Publishing

`npm run deploy` (`commercus-storefront publish dist`, from `@commercus/storefront`) publishes the
build. It runs in the deploy workflow only: the job's GitHub OIDC token tells Commercus which
repository it is, so there is no key or secret to set. Commercus accepts it from the shop's own
repository, on its default branch, from `.github/workflows/deploy.yml`; it uploads only the files
that changed and switches the site to the new release at once. The repository needs one variable,
`SITE_URL` (Commercus' provisioning sets it, with `COMMERCUS_PUBLISH_URL` where that is not the
default).

Locally, `npx commercus-storefront publish dist --dry-run` after `npm run build` checks the build
against Commercus' rules without publishing. The rules, and what the workflow does, are in
`docs/publiceren.md`. The Commercus admin shows every release under Website, and can put an earlier
one back.

## Working with an AI agent

The agent reads `AGENTS.md`; `prompts/` has example tasks. The rules there keep the shop safe: the
library for everything that touches the API, the hosted checkout for paying, no prices in code.

MIT licensed.
