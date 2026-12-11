import { createStorefront, type Storefront } from "@commercus/storefront";

let browser: Storefront | undefined;

/**
 * The storefront in the browser: one per page, shared by every island, the cart kept in localStorage.
 * The API is on the site's own domain (in `npm run dev`, the dev server passes it on).
 */
export function storefront(): Storefront {
  browser ??= createStorefront();
  return browser;
}
