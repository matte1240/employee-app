import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import AuthSessionProvider from "@/components/auth/session-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { BrandStyle } from "@/components/branding/brand-style";
import { BrandingProvider } from "@/lib/branding/context";
import { getBranding, getPublicBranding } from "@/lib/branding/config";
import { toHexColor } from "@/lib/branding/colors";
import "./globals.css";

/**
 * Branding is read from environment variables at request time so one build can
 * be deployed for several customers. That requires rendering at runtime rather
 * than baking the identity in at build time.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { appName, description } = getBranding();

  return {
    title: appName,
    description,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: appName,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const branding = getBranding();
  const { icons, theme, locale } = branding;

  const lightThemeColor = toHexColor(theme.light.background) ?? "#f8fafc";
  const darkThemeColor = toHexColor(theme.dark.background) ?? "#0f172a";

  return (
    <html lang={locale.language} suppressHydrationWarning>
      <head>
        {/* Default apple-touch-icon (iOS ignores media queries on apple-touch-icon) */}
        <link rel="apple-touch-icon" sizes="180x180" href={icons.appleTouchIcon} />
        {/* Light theme favicon */}
        <link rel="icon" href={icons.favicon} media="(prefers-color-scheme: light)" />
        {/* Dark theme favicon */}
        <link rel="icon" href={icons.faviconDark} media="(prefers-color-scheme: dark)" />
        {/* Theme color per scheme */}
        <meta name="theme-color" content={lightThemeColor} media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content={darkThemeColor} media="(prefers-color-scheme: dark)" />
        {/* Customer theme overrides, applied on top of the defaults in globals.css */}
        <BrandStyle />
      </head>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} min-h-screen bg-background text-foreground antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme={theme.defaultMode}
          enableSystem
          disableTransitionOnChange
        >
          <BrandingProvider branding={getPublicBranding()}>
            <AuthSessionProvider>{children}</AuthSessionProvider>
          </BrandingProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
