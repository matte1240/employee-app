import type { MetadataRoute } from "next";
import { getBranding } from "@/lib/branding/config";
import { toHexColor } from "@/lib/branding/colors";

/**
 * PWA manifest, generated per deployment.
 *
 * This replaces the former static `public/manifest.json` so the installed app's
 * name, icons and colors follow the branding configuration instead of being
 * fixed at build time. Served at `/manifest.webmanifest`.
 */
export const dynamic = "force-dynamic";

/** Every icon is registered for both `any` and `maskable` purposes. */
function iconEntries(sources: Record<number, string>) {
  return Object.entries(sources).flatMap(([size, src]) =>
    (["any", "maskable"] as const).map((purpose) => ({
      src,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose,
    })),
  );
}

export default function manifest(): MetadataRoute.Manifest {
  const { appName, shortName, description, icons, theme } = getBranding();

  return {
    name: appName,
    short_name: shortName,
    description,
    start_url: "/",
    display: "standalone",
    display_override: ["standalone"],
    background_color: toHexColor(theme.light.background) ?? "#f8fafc",
    theme_color: toHexColor(theme.dark.background) ?? "#0f172a",
    orientation: "portrait-primary",
    id: "/",
    icons: iconEntries(icons.pwa),
    // Not part of Next's Manifest type yet, but understood by Chromium.
    ...({ dark_icons: iconEntries(icons.pwaDark) } as Record<string, unknown>),
  };
}
