import { getBranding } from "@/lib/branding/config";
import type { BrandThemeTokens } from "@/lib/branding/types";

/**
 * Emits the customer's theme overrides as CSS custom properties.
 *
 * `app/globals.css` defines the full default token set at build time; this
 * block is rendered after it and overrides only the tokens the deployment
 * configured, so branding changes take effect from environment variables
 * without recompiling the CSS.
 */
function tokensToCss(tokens: BrandThemeTokens): string {
  return [
    `--primary: ${tokens.primary};`,
    `--primary-foreground: ${tokens.primaryForeground};`,
    `--accent: ${tokens.accent};`,
    `--accent-foreground: ${tokens.accentForeground};`,
    `--background: ${tokens.background};`,
    `--foreground: ${tokens.foreground};`,
    `--ring: ${tokens.ring};`,
    // Keep the primary chart series in step with the brand color.
    `--chart-1: ${tokens.primary};`,
  ].join(" ");
}

export function BrandStyle() {
  const { theme } = getBranding();

  const css = [
    `:root { ${tokensToCss(theme.light)} --radius: ${theme.radius}; ${theme.extraCssLight} }`,
    `.dark { ${tokensToCss(theme.dark)} ${theme.extraCssDark} }`,
  ].join("\n");

  return <style id="brand-theme">{css}</style>;
}
