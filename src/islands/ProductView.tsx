import { imagesFor, type Product, specsFor, StorefrontError, type Variant, viewFor } from "@commercus/storefront";
import { useEffect, useState } from "preact/hooks";
import { storefront } from "../lib/storefront";
import Model3D from "./Model3D";
import Orbit from "./Orbit";
import VariantPicker from "./VariantPicker";

interface Props {
  /** The product as the build (or the 404 page) saw it. */
  initial: Product;
  /** Its description as HTML, rendered from Markdown at build time; empty to render it here. */
  descriptionHtml: string;
}

/** Markdown to HTML in the browser, only when the description changed since the build. */
async function render(markdown: string | null | undefined): Promise<string> {
  if (!markdown) return "";
  const { marked } = await import("marked");
  return marked.parse(markdown);
}

/**
 * A product page: gallery, title, the variant choice, the specifications and the description. The gallery starts with
 * the chosen variant's own image, where it has one (a colour's photo or render). A product with a 3D
 * view (the variant's own or else the product's) gets a switch between "Galerij" and "3D": a model
 * the visitor turns, in the chosen colour, or pictures taken all around it. Built into the page,
 * then checked against the API in the browser, so a change in the admin shows before the next build
 * and a product that was removed says so instead of being sold.
 */
export default function ProductView({ initial, descriptionHtml }: Props) {
  const [product, setProduct] = useState(initial);
  const [description, setDescription] = useState(descriptionHtml);
  const [gone, setGone] = useState(false);
  // The variant the visitor chose: its own image leads the gallery.
  const [chosen, setChosen] = useState<Variant | undefined>(initial.variants[0]);
  const [mode, setMode] = useState<"gallery" | "3d">("gallery");

  useEffect(() => {
    if (!descriptionHtml && initial.description) render(initial.description).then(setDescription, () => {});
    storefront().product(initial.slug).then(
      (live) => {
        setProduct(live);
        if (live.description !== initial.description) render(live.description).then(setDescription, () => {});
      },
      (error: unknown) => {
        if (error instanceof StorefrontError && error.status === 404) setGone(true);
      },
    );
  }, [initial.slug]);

  const view = viewFor(product, chosen);
  const images = imagesFor(product, chosen);
  const specs = specsFor(product, chosen);
  // Without pictures, the 3D view is the gallery.
  const in3d = view !== undefined && (mode === "3d" || images.length === 0);

  if (gone) {
    return (
      <article>
        <h1>{initial.title}</h1>
        <p>Dit product is niet meer leverbaar. <a href="/producten/">Bekijk onze andere producten</a>.</p>
      </article>
    );
  }
  return (
    <article class="product">
      <div class="gallery">
        {view && images.length > 0 && (
          <div class="view-switch" role="group" aria-label="Weergave">
            <button type="button" aria-pressed={!in3d} onClick={() => setMode("gallery")}>
              Galerij
            </button>
            <button type="button" aria-pressed={in3d} onClick={() => setMode("3d")}>
              3D
            </button>
          </div>
        )}
        {in3d && view ? (
          view.kind === "MODEL" ? (
            <Model3D view={view} title={product.title} />
          ) : (
            <Orbit view={view} title={product.title} />
          )
        ) : images.length > 0 ? (
          <>
            {images.slice(0, 1).map((image) => (
              <img key={image.url} src={image.url} alt={image.alt ?? product.title} width={image.width} height={image.height} loading="eager" />
            ))}
            {images.slice(1).map((image) => (
              <img key={image.url} src={image.url} alt={image.alt ?? product.title} width={image.width} height={image.height} loading="lazy" />
            ))}
          </>
        ) : (
          <div class="placeholder" aria-hidden="true">✦</div>
        )}
      </div>
      <div>
        <h1>{product.title}</h1>
        <VariantPicker key={product.variants.map((v) => v.id).join(",")} product={product} onChoose={setChosen} />
        {specs.length > 0 && (
          <>
            <h2 class="specs-title">Specificaties</h2>
            <dl class="specs">
              {specs.map((spec) => (
                <div key={spec.name}>
                  <dt>{spec.name}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <div class="description" dangerouslySetInnerHTML={{ __html: description }} />
      </div>
    </article>
  );
}
