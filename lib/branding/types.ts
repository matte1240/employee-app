import type { HslTriplet } from "./colors";

/** Design tokens a customer may override, per color scheme. */
export type BrandThemeTokens = {
  primary: HslTriplet;
  primaryForeground: HslTriplet;
  accent: HslTriplet;
  accentForeground: HslTriplet;
  background: HslTriplet;
  foreground: HslTriplet;
  ring: HslTriplet;
};

export type BrandTheme = {
  light: BrandThemeTokens;
  dark: BrandThemeTokens;
  /** Border radius for cards, buttons and inputs, e.g. `0.75rem`. */
  radius: string;
  /** Theme this deployment starts in before the user picks one. */
  defaultMode: "light" | "dark" | "system";
  /** Raw CSS custom properties appended to the light/dark blocks (escape hatch). */
  extraCssLight: string;
  extraCssDark: string;
};

export type BrandLogos = {
  /** Logo shown on light backgrounds (navbar, login screen). */
  light: string;
  /** Logo shown on dark backgrounds. */
  dark: string;
  /** Logo embedded in emails on a light background. */
  email: string;
  /** Logo embedded in emails on the colored header band. */
  emailOnColor: string;
  /** Rendered width of the email logo, in pixels. */
  emailWidth: number;
  /**
   * Whether to print the app name next to the logo. Defaults to true for the
   * built-in square mark and false once a custom logo is supplied, since a
   * customer logo is usually a full lockup that already contains the name.
   */
  showAppName: boolean;
};

export type BrandIcons = {
  favicon: string;
  faviconDark: string;
  appleTouchIcon: string;
  /** PWA icons keyed by square size in pixels. */
  pwa: Record<number, string>;
  pwaDark: Record<number, string>;
};

/** Colors used by HTML emails, which cannot resolve CSS custom properties. */
export type BrandEmailColors = {
  header: string;
  headerText: string;
  button: string;
  buttonText: string;
};

export type BrandEmail = {
  /** Display name on the `From:` header. */
  fromName: string;
  /** Address users are told to contact for help. Empty to omit. */
  supportEmail: string;
  /** Footer line under the email body. */
  footer: string;
  colors: BrandEmailColors;
};

export type BrandLocale = {
  /** BCP 47 tag used for the `<html lang>` attribute. */
  language: string;
  /** ISO 3166-1 alpha-2 country used for the public holiday calendar. */
  holidayCountry: string;
  /** Optional state/region refinement for the holiday calendar. */
  holidayState: string;
  /** IANA timezone for scheduled jobs and date math. */
  timezone: string;
};

export type BrandingConfig = {
  /** Product name shown in the UI, page titles and emails. */
  appName: string;
  /** Short name for the PWA launcher, where space is tight. */
  shortName: string;
  /** Meta description and PWA description. */
  description: string;
  /** Legal entity shown in the copyright line. */
  companyName: string;
  /** Company website, linked from the login footer. Empty to omit. */
  companyUrl: string;
  /** Headline on the login screen. */
  tagline: string;
  /** Supporting paragraph under the headline. */
  taglineSubtitle: string;
  logos: BrandLogos;
  icons: BrandIcons;
  theme: BrandTheme;
  email: BrandEmail;
  locale: BrandLocale;
};

/**
 * The subset of the branding config that is safe and useful to hand to client
 * components. Kept identical to the full config today, but declared separately
 * so server-only fields can be added later without leaking them to the browser.
 */
export type PublicBrandingConfig = Omit<BrandingConfig, "email"> & {
  email: Pick<BrandEmail, "supportEmail">;
};
