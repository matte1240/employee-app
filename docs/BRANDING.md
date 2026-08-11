# 🎨 Branding & White-labelling

The application ships unbranded. Product name, logo, colors, icons, email
appearance and locale are all configuration, so the same codebase — and the same
Docker image — can be delivered to any number of customers.

Nothing about a customer's identity is compiled in: all `BRAND_*` variables are
read **at runtime**, on every request. Rebranding a running deployment means
editing `.env` and restarting the container. No rebuild, no fork.

> The only exception is `BRAND_IMAGE_HOSTS`, which extends the
> Content-Security-Policy and is therefore baked in at build time. It is only
> needed when logos are served from an external CDN.

---

## Quick start: branding a new customer

Three steps, about ten minutes.

### 1. Add the customer's logo

Drop the logo into `public/brand-assets/` (SVG preferred; a large square PNG
works), then generate every derived size:

```bash
npm run brand:icons -- --source public/brand-assets/logo.svg --out public/brand-assets
```

This writes the favicons, the PWA icons at 192/256/384/512 (light and dark), the
Apple touch icon and the two email logos. Useful flags:

| Flag | Purpose |
| --- | --- |
| `--dark-source <file>` | Separate logo for dark backgrounds |
| `--background "#ffffff"` | Solid backdrop instead of transparency |
| `--out <dir>` | Write somewhere other than `public/brand-assets` |

### 2. Fill in the environment

Copy the `🎨 Branding` block from `.env.example` into `.env` and edit it. A
minimal but complete customer configuration:

```bash
BRAND_APP_NAME="Presenze Acme"
BRAND_COMPANY_NAME="Acme S.p.A."
BRAND_COMPANY_URL="https://www.acme.example"

BRAND_LOGO_LIGHT=/brand-assets/logo.svg
BRAND_LOGO_DARK=/brand-assets/logo-dark.svg
BRAND_LOGO_EMAIL=/brand-assets/logo-email.png
BRAND_LOGO_EMAIL_ON_COLOR=/brand-assets/logo-email-white.png
BRAND_FAVICON=/brand-assets/favicon.png
BRAND_FAVICON_DARK=/brand-assets/favicon-dark.png
BRAND_APPLE_TOUCH_ICON=/brand-assets/apple-touch-icon.png
BRAND_ICON_192=/brand-assets/icon-192.png
BRAND_ICON_256=/brand-assets/icon-256.png
BRAND_ICON_384=/brand-assets/icon-384.png
BRAND_ICON_512=/brand-assets/icon-512.png

BRAND_PRIMARY_COLOR="#e11d48"
BRAND_PRIMARY_COLOR_DARK="#fb7185"
```

### 3. Restart

```bash
docker compose up -d
```

`docker-compose.yml` forwards the whole `.env` into the container and mounts
`public/brand-assets` read-only, so logo swaps need only a restart.

---

## What can be customized

### Identity

| Variable | Default | Appears in |
| --- | --- | --- |
| `BRAND_APP_NAME` | `Time Tracker` | Page titles, navbar, emails, Excel exports, PWA |
| `BRAND_APP_SHORT_NAME` | app name | Home-screen launcher label |
| `BRAND_APP_DESCRIPTION` | generic | `<meta description>`, PWA manifest |
| `BRAND_COMPANY_NAME` | app name | Copyright line on the login page |
| `BRAND_COMPANY_URL` | — | Links the copyright line; omitted when empty |
| `BRAND_TAGLINE` | Italian default | Login page headline |
| `BRAND_TAGLINE_SUBTITLE` | Italian default | Login page paragraph |
| `BRAND_SUPPORT_EMAIL` | — | Contact address shown to users |

### Logos

| Variable | Used for |
| --- | --- |
| `BRAND_LOGO_LIGHT` | Navbar, login, calendar header (light theme) |
| `BRAND_LOGO_DARK` | Same, dark theme (falls back to the light logo) |
| `BRAND_LOGO_EMAIL` | Logo attached to outgoing email |
| `BRAND_LOGO_EMAIL_ON_COLOR` | Variant for the colored email header band |
| `BRAND_LOGO_EMAIL_WIDTH` | Rendered email logo width in px |
| `BRAND_LOGO_SHOW_NAME` | Print the app name beside the logo |

Values are either root-relative paths served from `public/`
(`/brand-assets/logo.svg`) or absolute `https://` URLs. Remote hosts must also be
listed in `BRAND_IMAGE_HOSTS`, otherwise the CSP blocks them.

`BRAND_LOGO_SHOW_NAME` defaults to `true` while the built-in square mark is in
use and `false` once `BRAND_LOGO_LIGHT` is set, on the assumption that a customer
logo is a full lockup that already contains the name. Set it explicitly if your
logo is a symbol without a wordmark.

**Email logos are attached, not linked.** They travel with the message as
`cid:` attachments so they render even in clients that block remote images —
which is why only local paths under `public/` work there.

`brand:icons` also produces `logo-email-white.png`, a white silhouette for dark
or saturated email headers. It suits logos drawn as a glyph on transparency; a
solid-tile logo would flatten into a white rectangle, so the default
configuration uses the full-color file instead.

### Theme colors

Colors are given as plain hex and converted into the HSL design tokens the UI
uses. Setting `BRAND_PRIMARY_COLOR` alone is usually enough — the readable text
color on top of it is derived automatically from relative luminance.

| Variable | Controls |
| --- | --- |
| `BRAND_PRIMARY_COLOR` / `_DARK` | Buttons, links, active nav, focus rings, first chart series |
| `BRAND_ACCENT_COLOR` / `_DARK` | Hover states, subtle fills |
| `BRAND_BACKGROUND_COLOR` / `_DARK` | Page background, PWA splash, browser theme color |
| `BRAND_FOREGROUND_COLOR` / `_DARK` | Body text |
| `BRAND_PRIMARY_FOREGROUND` etc. | Explicit text-on-color overrides |
| `BRAND_RADIUS` | Corner radius (`0.75rem`, `0`, `1.5rem`, …) |
| `BRAND_DEFAULT_THEME` | `light`, `dark` or `system` for first-time visitors |

Any other token in `app/globals.css` can be overridden through the escape hatch:

```bash
BRAND_CSS_LIGHT="--destructive: 0 84% 60%; --border: 214 32% 91%"
BRAND_CSS_DARK="--destructive: 0 63% 31%"
```

Only well-formed `--token: value` declarations are accepted; anything else is
discarded rather than injected into the page.

### Email appearance

| Variable | Default |
| --- | --- |
| `BRAND_EMAIL_HEADER_COLOR` | `#0f172a` |
| `BRAND_EMAIL_HEADER_TEXT_COLOR` | `#ffffff` |
| `BRAND_EMAIL_BUTTON_COLOR` | `BRAND_PRIMARY_COLOR` |
| `BRAND_EMAIL_BUTTON_TEXT_COLOR` | `#ffffff` |
| `BRAND_EMAIL_FOOTER` | `<app name> © <year>` |

The `From:` display name defaults to `BRAND_APP_NAME`; `EMAIL_FROM_NAME`
overrides it.

Status colors stay fixed on purpose: a rejected leave request is red and a
failed backup is red in every deployment, because those colors carry meaning
rather than identity.

### Locale

| Variable | Default | Effect |
| --- | --- | --- |
| `BRAND_LANGUAGE` | `it` | `<html lang>` attribute |
| `BRAND_HOLIDAY_COUNTRY` | `IT` | Public holiday calendar (ISO 3166-1 alpha-2) |
| `BRAND_HOLIDAY_STATE` | — | Region/state refinement, e.g. `CA` for the US |
| `TZ` | `Europe/Rome` | Timezone for scheduled jobs and date math |

Holidays come from [`date-holidays`](https://www.npmjs.com/package/date-holidays),
which covers most countries. An unrecognized code logs a warning and falls back
to `IT` rather than breaking the calendar.

> **Interface language.** The UI copy is currently Italian and is not yet
> extracted into translation files. `BRAND_LANGUAGE` sets the document language
> and `BRAND_TAGLINE*` let you replace the login page copy, but selling into a
> non-Italian market needs a real i18n pass — the largest remaining piece of
> work for international resale.

---

## How it works

```
lib/branding/
├── types.ts     Shape of the configuration
├── colors.ts    hex ⇄ HSL conversion, contrast derivation
├── config.ts    Resolves env vars into a BrandingConfig (server)
└── context.tsx  React context so client components can read it
```

- **Server components** call `getBranding()` directly.
- **Client components** call `useBranding()`, which reads the config the root
  layout resolved and passed down through `BrandingProvider`. Client bundles
  never see `process.env`, so this indirection is what makes runtime branding
  work in the browser.
- `components/branding/brand-style.tsx` writes the configured tokens into a
  `<style>` block in `<head>`, overriding the compiled defaults from
  `globals.css`.
- `app/manifest.ts` generates the PWA manifest per deployment. There is no
  static `public/manifest.json` any more.
- `app/layout.tsx` is `force-dynamic`, since a page rendered at build time would
  bake in whatever branding was set on the build machine.

Environment values are treated as untrusted input on the way into HTML and CSS:
text is stripped of angle brackets, colors must parse as hex or an HSL triplet,
and asset paths must be root-relative or `http(s)` URLs. A malformed value falls
back to the default instead of reaching the page.

### Adding a new brandable value

1. Add the field to `BrandingConfig` in `lib/branding/types.ts`.
2. Resolve it in `resolveBranding()` in `lib/branding/config.ts` using the
   `text` / `asset` / `color` / `boolean` helpers, with a neutral default.
3. Read it via `getBranding()` (server) or `useBranding()` (client).
4. Document it in `.env.example` and in the tables above.

---

## Presets

`branding/presets/` holds ready-made configurations. To apply one, append it to
`.env`:

```bash
cat branding/presets/ivicolors.env >> .env
```

- `ivicolors.env` — the original Ivicolors deployment, kept as a worked example
  of a fully branded configuration. Its assets live in
  `public/branding/ivicolors/`.

---

## Checklist for a new customer

- [ ] Logo added to `public/brand-assets/` and `npm run brand:icons` run
- [ ] `BRAND_APP_NAME`, `BRAND_COMPANY_NAME`, `BRAND_COMPANY_URL` set
- [ ] `BRAND_LOGO_*` and `BRAND_ICON_*` pointed at the generated files
- [ ] `BRAND_PRIMARY_COLOR` (and the dark variant) set
- [ ] `BRAND_HOLIDAY_COUNTRY` and `TZ` match the customer's country
- [ ] `EMAIL_FROM`, SMTP credentials and `BRAND_EMAIL_FOOTER` configured
- [ ] A welcome email sent to yourself to check the logo and colors
- [ ] PWA installed on a phone to check the launcher icon and name
