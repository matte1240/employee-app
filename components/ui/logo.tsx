"use client";

import { useBranding } from "@/lib/branding/context";

/**
 * The deployment's logo.
 *
 * Both image variants are rendered and toggled with CSS rather than reading the
 * active theme in JS, so the correct one is in the server-rendered markup and
 * there is no flash on hydration. The wrapper carries the accessible name so it
 * survives whichever variant is hidden.
 *
 * With the built-in square mark the app name is printed next to it; a customer
 * supplying a full logo lockup gets the image alone. See `docs/BRANDING.md`.
 */
export function Logo({ className }: { className?: string }) {
  const { logos, appName } = useBranding();

  return (
    <span
      role="img"
      aria-label={appName}
      className={`inline-flex items-center gap-2.5 ${className ?? ""}`}
    >
      {/* eslint-disable @next/next/no-img-element -- deployment-supplied assets of unknown intrinsic size */}
      <img
        src={logos.light}
        alt=""
        aria-hidden="true"
        className="block h-full w-auto object-contain dark:hidden"
      />
      <img
        src={logos.dark}
        alt=""
        aria-hidden="true"
        className="hidden h-full w-auto object-contain dark:block"
      />
      {/* eslint-enable @next/next/no-img-element */}

      {logos.showAppName && (
        <span
          aria-hidden="true"
          className="whitespace-nowrap text-[1.1em] font-semibold tracking-tight text-foreground"
        >
          {appName}
        </span>
      )}
    </span>
  );
}
