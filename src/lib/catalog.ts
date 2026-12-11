/**
 * The catalogue as the build sees it: read once per build from the storefront API on the shop's own
 * domain (SITE_URL), product pages made from it. Without SITE_URL, or while the domain does not answer
 * yet (a new shop, before its DNS is in place), the build goes on with an empty shop and a warning:
 * the site is still published, its pages fill in from the API in the browser, and the next build has
 * them all.
 */
import { createStorefront, type Category, type Product, type ProductSummary } from "@commercus/storefront";

export interface Catalog {
  products: ProductSummary[];
  details: Map<string, Product>;
  categories: Category[];
}

let loading: Promise<Catalog> | undefined;

export function catalog(): Promise<Catalog> {
  loading ??= load();
  return loading;
}

async function load(): Promise<Catalog> {
  const empty: Catalog = { products: [], details: new Map(), categories: [] };
  const origin: string | undefined = import.meta.env.SITE_URL;
  if (!origin) {
    console.warn("[catalog] SITE_URL is not set: building without products");
    return empty;
  }
  const api = createStorefront({ origin, storage: null });
  try {
    const [products, categories] = await Promise.all([api.products(), api.categories()]);
    const details = new Map<string, Product>();
    for (const summary of products) details.set(summary.slug, await api.product(summary.slug));
    return { products, details, categories };
  } catch (error) {
    console.warn(`[catalog] Could not read the catalogue from ${origin}: ${error}`);
    return empty;
  }
}
