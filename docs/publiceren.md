# Publiceren

Commercus publiceert de gebouwde site en serveert hem op het domein van de winkel.
`.github/workflows/deploy.yml` bouwt de site en roept daarna `npm run deploy` aan, dat is
`commercus-storefront publish dist` uit `@commercus/storefront`.

## Wanneer

- Bij elke push naar `main`.
- Als Commercus om een nieuwe build vraagt, kort nadat de eigenaar de catalogus wijzigt
  (`workflow_dispatch` met een `build_id`).
- Elke dag om 03:17 UTC, als vangnet.
- Een pull request wordt alleen gebouwd en gecontroleerd, niet gepubliceerd.

Er draait steeds één publicatie tegelijk; een volgende wacht tot de vorige klaar is.

## Hoe

1. De bin berekent van elk bestand in `dist/` de sha256 en de grootte, en controleert de regels
   hieronder.
2. Hij vraagt GitHub om een OIDC-token. Daaraan herkent Commercus de repository, en dus de winkel.
   Commercus accepteert alleen tokens van de eigen repository van de winkel, van de standaardbranch
   en van `.github/workflows/deploy.yml`. Daarom heeft alleen de deploy-job `id-token: write`, en
   staan er geen sleutels of secrets in de repository.
3. Commercus geeft upload-adressen voor de bestanden die het nog niet heeft. Wat niet veranderde,
   gaat niet opnieuw over de lijn; een build die al live staat, wordt niet opnieuw gepubliceerd.
4. Commercus controleert de bestanden, maakt er een release van en zet die live. De bin wacht daarop
   en zet de uitkomst in de samenvatting van de workflow-run.
5. Mislukt de build, dan meldt `commercus-storefront report-failure` dat aan Commercus.

In de Commercus-admin staan onder Website alle releases. Daar kun je een eerdere release terugzetten;
nieuwe builds blijven dan klaarstaan tot iemand er een live zet of "Weer automatisch" kiest.

De repository heeft één variabele nodig, `SITE_URL` (`https://` en het domein van de winkel). De
provisioning van Commercus zet die, en `COMMERCUS_PUBLISH_URL` als de publicatie-API ergens anders
staat dan `https://api.commercus.nl/api/v1/publish`.

## Regels voor een build

Commercus weigert een build die een van deze regels breekt; de bin controleert ze eerst.

- Een `index.html` in de root.
- Hoogstens 10.000 bestanden, 25 MB per bestand en 250 MB in totaal.
- Paden in Unicode NFC, hoogstens 512 bytes en 16 mappen diep, zonder `\`, `%`, `?`, `#`,
  stuurtekens of `.`- en `..`-delen.
- Alleen deze extensies (Commercus geeft ze hun Content-Type): html, css, js, mjs, json, map,
  webmanifest, xml, txt, svg, png, jpg, jpeg, webp, avif, gif, ico, woff, woff2, pdf. Een bestand
  zonder extensie, zoals `_headers` of `.DS_Store`, kan dus niet in `public/`.

Bestanden onder `_astro/` hebben een hash in hun naam en worden een jaar gecachet; al het andere
controleert de browser bij elk bezoek.

## Lokaal

```bash
npm run build
npx commercus-storefront publish dist --dry-run
```

Dat controleert de build zonder iets te publiceren. Echt publiceren kan alleen vanuit de workflow.
