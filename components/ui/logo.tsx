"use client";

/*
 * Branded logos are arbitrary customer assets — most often SVG — served from
 * /public at a fixed rendered size. next/image adds no optimization for them
 * and would need per-customer remotePatterns config, so plain <img> is right
 * here.
 */
/* eslint-disable @next/next/no-img-element */

import { useBranding } from "@/components/branding/branding-provider";

/**
 * Brand wordmark.
 *
 * Renders the configured logo assets when `logo.light` is set (with a separate
 * dark-mode asset when `logo.dark` is provided), and otherwise falls back to a
 * generated wordmark built from the application name — so a fresh deployment
 * looks finished before any artwork exists.
 *
 * Configure it in `branding.config.ts` or via BRAND_LOGO_* environment
 * variables. Assets must be served from `/public` to satisfy the app's CSP.
 */
export function Logo({ className }: { className?: string }) {
  const { app, logo } = useBranding();
  const alt = logo.alt ?? app.name;

  if (!logo.light) {
    return <WordmarkFallback name={app.name} className={className} />;
  }

  const darkSrc = logo.dark ?? logo.light;
  const hasDarkVariant = darkSrc !== logo.light;

  if (!hasDarkVariant) {
    return (
      <img
        src={logo.light}
        alt={alt}
        width={logo.width}
        height={logo.height}
        className={className}
      />
    );
  }

  return (
    <>
      <img
        src={logo.light}
        alt={alt}
        width={logo.width}
        height={logo.height}
        className={`dark:hidden ${className ?? ""}`}
      />
      <img
        src={darkSrc}
        alt={alt}
        width={logo.width}
        height={logo.height}
        className={`hidden dark:block ${className ?? ""}`}
      />
    </>
  );
}

/**
 * Text wordmark used when no logo asset is configured. It is an SVG so it
 * scales with the same `h-*` utility classes the image variants use, and it
 * picks up the current theme through `currentColor` and the primary token.
 */
function WordmarkFallback({ name, className }: { name: string; className?: string }) {
  const initials = getInitials(name);
  const badgeWidth = 52;
  // Rough advance width for the 32px label; generous so long names never clip.
  const width = badgeWidth + 12 + name.length * 20;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} 52`}
      preserveAspectRatio="xMinYMid meet"
      className={`text-foreground ${className ?? ""}`}
      role="img"
      aria-label={name}
    >
      <rect
        x="0"
        y="0"
        width={badgeWidth}
        height="52"
        rx="12"
        fill="hsl(var(--primary))"
      />
      <text
        x={badgeWidth / 2}
        y="27"
        textAnchor="middle"
        dominantBaseline="central"
        fill="hsl(var(--primary-foreground))"
        fontSize="24"
        fontWeight="700"
        fontFamily="var(--font-sans, system-ui), sans-serif"
      >
        {initials}
      </text>
      <text
        x={badgeWidth + 12}
        y="27"
        dominantBaseline="central"
        fill="currentColor"
        fontSize="32"
        fontWeight="600"
        letterSpacing="-0.5"
        fontFamily="var(--font-sans, system-ui), sans-serif"
      >
        {name}
      </text>
    </svg>
  );
}

/** First letters of the first two words, e.g. "Presenze Acme" → "PA". */
function getInitials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return letters || "?";
}
