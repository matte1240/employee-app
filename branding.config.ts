import type { BrandingOverrides } from "@/types/branding";
import { ivicolorsPreset } from "@/branding/presets/ivicolors";

/**
 * ============================================================================
 *  BRANDING — start here when you deploy this product for a new customer.
 * ============================================================================
 *
 * Everything declared below is merged on top of `branding/presets/neutral.ts`,
 * so you only need to list what differs from the neutral baseline. Anything you
 * leave out keeps the neutral default.
 *
 * Three ways to configure, from most to least specific (later wins):
 *
 *   1. `branding/presets/neutral.ts` — the unbranded baseline (do not edit).
 *   2. This file — the customer's brand, committed to their repository.
 *   3. BRAND_* environment variables — per-deployment overrides that require no
 *      rebuild. See `.env.example` and `docs/WHITE_LABEL.md` for the full list.
 *
 * To start a clean, unbranded build, replace the export below with an empty
 * object:
 *
 *   const branding: BrandingOverrides = {};
 *
 * To brand it for a new customer, replace it with their own values:
 *
 *   const branding: BrandingOverrides = {
 *     app: { name: "Presenze Acme", shortName: "Acme", description: "..." },
 *     company: { name: "Acme S.p.A.", website: "https://acme.example" },
 *     logo: {
 *       light: "/branding/acme-logo-light.svg",
 *       dark: "/branding/acme-logo-dark.svg",
 *       icon: "/branding/acme-mark.svg",
 *     },
 *     theme: { light: { primary: "18 90% 48%" }, dark: { primary: "18 90% 58%" } },
 *   };
 *
 * Leaving `logo.light` unset is fine: the app renders a text wordmark built
 * from `app.name` until real assets exist.
 *
 * After swapping the logo, regenerate the favicons and PWA icons with:
 *
 *   npm run brand:icons -- --source public/branding/acme-mark.svg
 */
const branding: BrandingOverrides = ivicolorsPreset;

export default branding;
