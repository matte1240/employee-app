/**
 * White-label branding configuration.
 *
 * Every customer-visible identity detail — product name, logo, colors, icons,
 * email look, locale — is resolved here from environment variables, with
 * neutral defaults that ship in `public/branding/`. Nothing in the application
 * hardcodes a brand.
 *
 * Values are read at request time on the server (not inlined at build time), so
 * a single Docker image can be shipped to several customers and rebranded
 * purely through env vars. See `docs/BRANDING.md`.
 */
import { readableForeground, toHexColor, toHslTriplet } from "./colors";
import type {
  BrandThemeTokens,
  BrandingConfig,
  PublicBrandingConfig,
} from "./types";

/**
 * Strip characters that would let an env value break out of the HTML/CSS
 * context it gets injected into. Deployers control these values, but a typo
 * should degrade the text rather than the page.
 */
function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, "").trim();
}

function text(key: string, fallback: string): string {
  const raw = process.env[key];
  if (raw === undefined) return fallback;

  const sanitized = sanitizeText(raw);
  return sanitized || fallback;
}

/**
 * Resolve an asset reference to something safe to put in `src`/`href`.
 * Accepts a root-relative path (`/branding/logo.svg`) or an absolute http(s)
 * URL; anything else (notably `javascript:` and `data:`) falls back.
 *
 * Remote URLs also need the host allow-listed in the CSP — see
 * `BRAND_IMAGE_HOSTS` in `next.config.ts`.
 */
function asset(key: string, fallback: string): string {
  const raw = process.env[key]?.trim();
  if (!raw) return fallback;

  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;

  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    // Not a URL — fall through to the default.
  }

  return fallback;
}

function color(key: string, fallback: string): string {
  return toHslTriplet(process.env[key]) ?? fallback;
}

/**
 * Resolve a color to literal hex, for the contexts that cannot use CSS custom
 * properties: HTML emails, the PWA manifest and `<meta name="theme-color">`.
 */
function hexColor(key: string, fallback: string): string {
  return toHexColor(process.env[key]) ?? fallback;
}

/**
 * Resolve a foreground token: an explicit override wins, otherwise it is
 * derived from the matching background so a customer only has to set one color.
 */
function foregroundFor(key: string, backgroundKey: string, fallback: string): string {
  return (
    toHslTriplet(process.env[key]) ??
    readableForeground(process.env[backgroundKey]) ??
    fallback
  );
}

function boolean(key: string, fallback: boolean): boolean {
  const raw = process.env[key]?.trim().toLowerCase();
  if (raw === undefined || raw === "") return fallback;
  return raw === "true" || raw === "1" || raw === "yes";
}

function number(key: string, fallback: number): number {
  const parsed = Number(process.env[key]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Allow only simple CSS custom property declarations in the escape hatch. */
function extraCss(key: string): string {
  const raw = process.env[key]?.trim();
  if (!raw) return "";

  return raw
    .split(";")
    .map((declaration) => declaration.trim())
    .filter((declaration) => /^--[a-z0-9-]+\s*:\s*[^;{}<>@]+$/i.test(declaration))
    .map((declaration) => `${declaration};`)
    .join(" ");
}

/** Defaults for the light color scheme, matching `app/globals.css`. */
const DEFAULT_LIGHT: BrandThemeTokens = {
  primary: "221.2 83.2% 53.3%",
  primaryForeground: "210 40% 98%",
  accent: "210 40% 96.1%",
  accentForeground: "222.2 47.4% 11.2%",
  background: "210 40% 98%",
  foreground: "222.2 84% 4.9%",
  ring: "221.2 83.2% 53.3%",
};

/** Defaults for the dark color scheme, matching `app/globals.css`. */
const DEFAULT_DARK: BrandThemeTokens = {
  primary: "217.2 91.2% 59.8%",
  primaryForeground: "222.2 47.4% 11.2%",
  accent: "217.2 32.6% 17.5%",
  accentForeground: "210 40% 98%",
  background: "222.2 84% 4.9%",
  foreground: "210 40% 98%",
  ring: "224.3 76.3% 48%",
};

function resolveDefaultMode(): BrandingConfig["theme"]["defaultMode"] {
  const raw = process.env.BRAND_DEFAULT_THEME?.trim().toLowerCase();
  return raw === "light" || raw === "dark" ? raw : "system";
}

function resolveBranding(): BrandingConfig {
  const appName = text("BRAND_APP_NAME", "Time Tracker");
  const companyName = text("BRAND_COMPANY_NAME", appName);

  return {
    appName,
    shortName: text("BRAND_APP_SHORT_NAME", appName),
    description: text(
      "BRAND_APP_DESCRIPTION",
      "Employee time tracking, leave management and reporting",
    ),
    companyName,
    companyUrl: asset("BRAND_COMPANY_URL", ""),
    tagline: text("BRAND_TAGLINE", "Gestione Presenze e Orari"),
    taglineSubtitle: text(
      "BRAND_TAGLINE_SUBTITLE",
      "Traccia le tue attività giornaliere, gestisci il tuo tempo in modo efficiente e mantieni il team sincronizzato con il nostro sistema intuitivo.",
    ),

    logos: {
      light: asset("BRAND_LOGO_LIGHT", "/branding/logo-mark.svg"),
      dark: asset("BRAND_LOGO_DARK", asset("BRAND_LOGO_LIGHT", "/branding/logo-mark-dark.svg")),
      email: asset("BRAND_LOGO_EMAIL", "/branding/logo-email.png"),
      // The white silhouette (`logo-email-white.png`, also produced by
      // `npm run brand:icons`) suits logos that are glyph-on-transparent. The
      // built-in mark is a solid tile, so it would flatten to a white square —
      // the full-color file reads better on the default dark header.
      emailOnColor: asset("BRAND_LOGO_EMAIL_ON_COLOR", "/branding/logo-email.png"),
      // A square mark needs far less width than a horizontal logo lockup.
      emailWidth: number("BRAND_LOGO_EMAIL_WIDTH", process.env.BRAND_LOGO_EMAIL ? 180 : 72),
      // A supplied logo is assumed to be a full lockup that already spells out
      // the name; the built-in mark does not, so the name is printed beside it.
      showAppName: boolean("BRAND_LOGO_SHOW_NAME", !process.env.BRAND_LOGO_LIGHT?.trim()),
    },

    icons: {
      favicon: asset("BRAND_FAVICON", "/branding/favicon.png"),
      faviconDark: asset("BRAND_FAVICON_DARK", asset("BRAND_FAVICON", "/branding/favicon-dark.png")),
      appleTouchIcon: asset("BRAND_APPLE_TOUCH_ICON", "/branding/apple-touch-icon.png"),
      pwa: {
        192: asset("BRAND_ICON_192", "/branding/icon-192.png"),
        256: asset("BRAND_ICON_256", "/branding/icon-256.png"),
        384: asset("BRAND_ICON_384", "/branding/icon-384.png"),
        512: asset("BRAND_ICON_512", "/branding/icon-512.png"),
      },
      pwaDark: {
        192: asset("BRAND_ICON_192_DARK", "/branding/icon-192-dark.png"),
        256: asset("BRAND_ICON_256_DARK", "/branding/icon-256-dark.png"),
        384: asset("BRAND_ICON_384_DARK", "/branding/icon-384-dark.png"),
        512: asset("BRAND_ICON_512_DARK", "/branding/icon-512-dark.png"),
      },
    },

    theme: {
      light: {
        primary: color("BRAND_PRIMARY_COLOR", DEFAULT_LIGHT.primary),
        primaryForeground: foregroundFor(
          "BRAND_PRIMARY_FOREGROUND",
          "BRAND_PRIMARY_COLOR",
          DEFAULT_LIGHT.primaryForeground,
        ),
        accent: color("BRAND_ACCENT_COLOR", DEFAULT_LIGHT.accent),
        accentForeground: foregroundFor(
          "BRAND_ACCENT_FOREGROUND",
          "BRAND_ACCENT_COLOR",
          DEFAULT_LIGHT.accentForeground,
        ),
        background: color("BRAND_BACKGROUND_COLOR", DEFAULT_LIGHT.background),
        foreground: color("BRAND_FOREGROUND_COLOR", DEFAULT_LIGHT.foreground),
        ring: color("BRAND_PRIMARY_COLOR", DEFAULT_LIGHT.ring),
      },
      dark: {
        primary: color("BRAND_PRIMARY_COLOR_DARK", DEFAULT_DARK.primary),
        primaryForeground: foregroundFor(
          "BRAND_PRIMARY_FOREGROUND_DARK",
          "BRAND_PRIMARY_COLOR_DARK",
          DEFAULT_DARK.primaryForeground,
        ),
        accent: color("BRAND_ACCENT_COLOR_DARK", DEFAULT_DARK.accent),
        accentForeground: foregroundFor(
          "BRAND_ACCENT_FOREGROUND_DARK",
          "BRAND_ACCENT_COLOR_DARK",
          DEFAULT_DARK.accentForeground,
        ),
        background: color("BRAND_BACKGROUND_COLOR_DARK", DEFAULT_DARK.background),
        foreground: color("BRAND_FOREGROUND_COLOR_DARK", DEFAULT_DARK.foreground),
        ring: color("BRAND_PRIMARY_COLOR_DARK", DEFAULT_DARK.ring),
      },
      radius: /^[0-9.]+(rem|px|em)$/.test(process.env.BRAND_RADIUS?.trim() ?? "")
        ? process.env.BRAND_RADIUS!.trim()
        : "0.75rem",
      defaultMode: resolveDefaultMode(),
      extraCssLight: extraCss("BRAND_CSS_LIGHT"),
      extraCssDark: extraCss("BRAND_CSS_DARK"),
    },

    email: {
      fromName: text("EMAIL_FROM_NAME", appName),
      supportEmail: text("BRAND_SUPPORT_EMAIL", ""),
      footer: text("BRAND_EMAIL_FOOTER", `${appName} © ${new Date().getFullYear()}`),
      colors: {
        // Neutral dark band by default so any logo color sits on it cleanly;
        // the call-to-action carries the brand color instead.
        header: hexColor("BRAND_EMAIL_HEADER_COLOR", "#0f172a"),
        headerText: hexColor("BRAND_EMAIL_HEADER_TEXT_COLOR", "#ffffff"),
        button: hexColor("BRAND_EMAIL_BUTTON_COLOR", hexColor("BRAND_PRIMARY_COLOR", "#2563eb")),
        buttonText: hexColor("BRAND_EMAIL_BUTTON_TEXT_COLOR", "#ffffff"),
      },
    },

    locale: {
      language: text("BRAND_LANGUAGE", "it"),
      holidayCountry: text("BRAND_HOLIDAY_COUNTRY", "IT").toUpperCase().slice(0, 2),
      holidayState: text("BRAND_HOLIDAY_STATE", ""),
      timezone: text("TZ", "Europe/Rome"),
    },
  };
}

/**
 * Read the branding configuration for the current deployment.
 *
 * Server-side only: values come from non-`NEXT_PUBLIC_` env vars, so a client
 * component calling this would silently get the defaults. Client components
 * should use `useBranding()` from `lib/branding/context` instead, which reads
 * the config the root layout passed down.
 */
export function getBranding(): BrandingConfig {
  // Resolved per call rather than cached at module load so a container restart
  // with new env vars takes effect without rebuilding.
  return resolveBranding();
}

/** The branding subset handed to client components. */
export function getPublicBranding(): PublicBrandingConfig {
  const { email, ...rest } = getBranding();
  return { ...rest, email: { supportEmail: email.supportEmail } };
}
