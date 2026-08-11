# Customer brand assets

Put the deployment's logo files in this folder. Everything here is served at
`/brand-assets/<filename>`, which is the path the `BRAND_LOGO_*` and
`BRAND_ICON_*` environment variables expect.

## Quick start

1. Drop your logo in here, ideally as SVG (a large square PNG works too):

   ```
   public/brand-assets/logo.svg
   ```

2. Generate every derived size — favicons, PWA icons, email logos:

   ```bash
   npm run brand:icons -- --source public/brand-assets/logo.svg --out public/brand-assets
   ```

   Add `--dark-source public/brand-assets/logo-dark.svg` if you have a variant
   for dark backgrounds, and `--background "#ffffff"` if your logo needs a solid
   backdrop rather than transparency.

3. Point the environment at the results (see `.env.example` for the full list):

   ```bash
   BRAND_LOGO_LIGHT=/brand-assets/logo.svg
   BRAND_LOGO_DARK=/brand-assets/logo-dark.svg
   BRAND_FAVICON=/brand-assets/favicon.png
   BRAND_ICON_512=/brand-assets/icon-512.png
   ```

Leaving these unset falls back to the neutral built-in mark in
`public/branding/`. Full guide: [`docs/BRANDING.md`](../../docs/BRANDING.md).

## Docker

`docker-compose.yml` mounts this directory into the container read-only, so you
can replace logos and restart without rebuilding the image.
