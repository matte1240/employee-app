import type { BrandingOverrides } from "@/types/branding";

/**
 * Ivicolors — the original customer this product was built for.
 *
 * Kept as a preset so it can be selected (or dropped) without touching code.
 * Use it as a worked example of what a fully-populated customer brand looks like.
 */
export const ivicolorsPreset: BrandingOverrides = {
  app: {
    name: "Presenze Ivicolors",
    shortName: "Presenze",
    description: "Gestione presenze e orari dipendenti Ivicolors",
  },

  company: {
    name: "Ivicolors",
  },

  logo: {
    light: "/branding/ivicolors-logo-light.svg",
    dark: "/branding/ivicolors-logo-dark.svg",
    alt: "Ivicolors",
    width: 257,
    height: 52,
    emailLight: "IVICOLORS_marchio.png",
    emailDark: "IVI_white_marchio.png",
  },
};
