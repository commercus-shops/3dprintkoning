import { facetsFor, filterProducts, type ProductSummary, type Selection, selectionFrom, selectionTo } from "@commercus/storefront";
import { useEffect, useState } from "preact/hooks";
import { storefront } from "../lib/storefront";
import ProductCard from "./ProductCard";
import ProductFilters from "./ProductFilters";

interface Props {
  /** The list as the build saw it: rendered into the page, and shown until the API answers. */
  initial: ProductSummary[];
  /** Only the products in this category. */
  category?: string;
  /** At most this many, e.g. on the homepage. */
  limit?: number;
  /** A heading above the grid, and a link below it; left out when there are no products. */
  heading?: string;
  more?: { href: string; label: string };
  /** Whether visitors can filter the list, on price, properties and options; what they choose is in the address. */
  filters?: boolean;
  /** The text when there are no products; without it, nothing is shown. */
  empty?: string;
}

/**
 * A list of products, built into the page and then refreshed from the API in the browser: a product
 * added, changed or removed in the admin shows here at once, before the site is rebuilt. When the API
 * cannot be reached the built list stays. The filters are the browser's: it has the whole list.
 */
export default function ProductGrid({ initial, category, limit, heading, more, filters, empty }: Props) {
  const [products, setProducts] = useState(initial);
  useEffect(() => {
    storefront().products(category ? { category } : undefined).then(setProducts, () => {});
  }, [category]);

  // The page's address holds what is chosen, so a link has it and the back button undoes it.
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (!filters) return;
    const read = () => setSearch(window.location.search);
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [filters]);
  const selection = filters ? selectionFrom(new URLSearchParams(search), products) : {};
  const facets = filters ? facetsFor(products, selection) : [];
  const select = (next: Selection) => {
    const query = selectionTo(next, products, new URLSearchParams(search)).toString();
    window.history.pushState(null, "", window.location.pathname + (query && `?${query}`) + window.location.hash);
    setSearch(query && `?${query}`);
  };

  if (products.length === 0) return empty ? <p>{empty}</p> : null;
  const found = filters ? filterProducts(products, selection) : products;
  const shown = limit ? found.slice(0, limit) : found;
  const grid = <div class="grid">{shown.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
  return (
    <>
      {heading && <h2>{heading}</h2>}
      {facets.length > 0 ? (
        <div class="filtered">
          <ProductFilters facets={facets} selection={selection} onChange={select} />
          <div>
            <p class="note" role="status">{found.length === 1 ? "1 product" : `${found.length} producten`}</p>
            {found.length > 0 ? grid : (
              <p>
                Geen producten met deze filters.{" "}
                <button type="button" class="link" onClick={() => select({})}>Wis filters</button>
              </p>
            )}
          </div>
        </div>
      ) : (
        grid
      )}
      {more && <p><a href={more.href}>{more.label}</a></p>}
    </>
  );
}
