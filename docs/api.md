# De storefront-API en de bibliotheek

De site praat met Commercus via [`@commercus/storefront`](https://github.com/commercus/storefront),
nooit met eigen `fetch`-code.

De API staat op het eigen domein van de winkel, onder `/api/v1/storefront`. Commercus herkent de
winkel aan dat domein: er is geen sleutel, en de browser praat met dezelfde site (geen CORS).

## Bij het bouwen

`src/lib/catalog.ts` leest de producten, hun details en de categorieën van het domein in `SITE_URL`
(`createStorefront({ origin: SITE_URL, storage: null })`), en `getStaticPaths` maakt er pagina's van.
Zonder `SITE_URL`, of zolang het domein nog niet antwoordt, bouwt de site zonder producten; de
pagina's vullen zich dan in de browser.

## Lokaal ontwikkelen

`npm run dev` stuurt `/api` door naar de winkel (de `commercus()`-integratie in `astro.config.mjs`):
naar `COMMERCUS_SHOP_URL`, en anders naar `SITE_URL`. Zo werkt de site op <http://localhost:4321>
net als live. Cookies, inloggegevens en `Origin` gaan niet mee, net als live.

- Een Commercus-backend op je eigen machine kent de winkel als `<slug>.localhost`:
  `COMMERCUS_SHOP_URL=http://<slug>.localhost:8080`.
- Staging kent de winkel als `<slug>.commercus.ruddur.cloud` (alleen de API):
  `COMMERCUS_SHOP_URL=https://<slug>.commercus.ruddur.cloud`.

De productpagina's zelf komen ook in `npm run dev` van `SITE_URL`; de islands verversen ze daarna
via de doorgestuurde API.

## In de browser (islands)

```tsx
import { useCart, usePrices } from "@commercus/storefront/hooks/preact";
import { storefront } from "../lib/storefront";

const { cart, count, add, update, remove, checkout } = useCart(storefront());
```

| Aanroep | Wat het doet |
| --- | --- |
| `useCart(shop)` | De winkelwagen, overal gelijk; `add`, `update`, `remove`, `checkout` |
| `usePrices(shop, ids)` | Prijs en voorraad van vandaag per variant |
| `useOrder(shop, id, token)` | De bestelling op de bedankpagina |
| `shop.downloadInvoice(id, token)` | De factuur als pdf |
| `shop.invoiceUrl(id, token)` | Een gewone link naar de factuur |

Prijzen zijn in euro's, inclusief btw (`formatPrice` maakt er `€ 12,50` van). Een fout is een
`StorefrontError` met `status`, `code` (bijvoorbeeld `OUT_OF_STOCK`, `NOT_FOUND`, `RATE_LIMITED`) en
`detail` (Engels, voor ontwikkelaars; toon bezoekers een eigen tekst). `error.outOfStock` betekent:
niet genoeg op voorraad; `error.rateLimited`: even te veel verzoeken, probeer het zo opnieuw.

In een lijst heeft een product een laagste en een hoogste prijs (`priceFrom`, `priceTo`); `ProductCard`
zet er alleen "vanaf" voor als die verschillen.

Een product kan eigenschappen hebben (`product.properties`: schaal, materiaal, inhoud), die de eigenaar in de
Commercus-admin invult. `specsFor(product, variant)` geeft de regels voor "Specificaties" op de productpagina:
de eigenschappen, en de opties met de waarde van de gekozen variant.

`/producten/` en de categoriepagina's hebben filters (`ProductGrid` met `filters`, en `ProductFilters`): op prijs,
op eigenschappen en op opties. `facetsFor` bepaalt welke filters er zijn en laat weg wat niets oplevert;
`filterProducts` past ze toe. Een getal krijgt een schuif, een tekst selectievakjes. De keuze staat in het
adres (`?kleur=goud&prijs=10..25`), dus een link ernaartoe werkt ook. Filteren gebeurt in de browser, op de hele lijst.

Een verborgen product (ingesteld in de Commercus-admin) staat in geen enkele lijst en krijgt dus ook geen
eigen pagina bij het bouwen. Wie de link heeft, ziet het via de 404-pagina (`NotBuiltYet`), die het uit de
API haalt, en kan het gewoon bestellen.

Een variant kan een eigen afbeelding hebben (`variant.imageId`, een van de afbeeldingen van het
product, ingesteld in de Commercus-admin). `imagesFor(product, variant)` geeft de galerij: die
afbeelding vooraan, dan de afbeeldingen die bij geen variant horen. De afbeeldingen van andere varianten
staan er niet bij. `ProductView` gebruikt het, zodat de foto meeloopt met de gekozen kleur.

Een product kan een 3D-weergave hebben (`product.views`), per variant of voor het hele product.
`viewFor(product, variant)` geeft die van de gekozen variant, anders die van het product. Dan krijgt
de galerij een schakelaar "Galerij" / "3D":

- **Een 3D-model** (`kind: "MODEL"`): het eiland `Model3D` toont het GLB-bestand met Googles
  `<model-viewer>`, in de kleur van de variant (`view.colour`). Dat script is groot (zo'n 290 kB) en
  wordt pas geladen als de bezoeker "3D" kiest, net als het model zelf, dat enkele MB's kan zijn.
- **Rondom gefotografeerd** (`kind: "ORBIT"`): het eiland `Orbit` toont rijen beelden van laag naar
  hoog, elke rij één WebP met `view.columns` vierkante beelden naast elkaar. Slepen draait het product
  rond en kantelt het; zoomen kan met de knoppen, knijpen of ctrl en het scrollwiel. De rij waarop hij
  begint laadt eerst, de rest zodra de bezoeker beweegt.

Een 3D-weergave kan een stilstaand beeld hebben (`view.still`). Dat staat niet in `product.images`.
`ProductView` toont het bij een product zonder afbeeldingen, met de knop "Bekijk in 3D" erop, en
`Model3D` en `Orbit` tonen het tot de weergave geladen is. In een productlijst is het de `image` van een
product zonder afbeeldingen. Heeft het product geen afbeeldingen en ook geen stilstaand beeld, dan
opent de pagina meteen in 3D.
