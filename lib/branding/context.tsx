"use client";

import { createContext, useContext } from "react";
import { getPublicBranding } from "./config";
import { configureHolidays } from "@/lib/utils/holiday-utils";
import type { PublicBrandingConfig } from "./types";

/**
 * Falling back to the resolved defaults (rather than throwing) keeps isolated
 * renders — Storybook, tests, error boundaries above the provider — working.
 */
const BrandingContext = createContext<PublicBrandingConfig | null>(null);

export function BrandingProvider({
  branding,
  children,
}: {
  branding: PublicBrandingConfig;
  children: React.ReactNode;
}) {
  // The browser cannot read the server's environment, so the holiday calendar
  // is pointed at the configured country here, before any child renders a
  // calendar. It is idempotent, so running on every render is harmless.
  configureHolidays(branding.locale.holidayCountry, branding.locale.holidayState);

  return (
    <BrandingContext.Provider value={branding}>{children}</BrandingContext.Provider>
  );
}

/** Read the current deployment's branding from a client component. */
export function useBranding(): PublicBrandingConfig {
  return useContext(BrandingContext) ?? getPublicBranding();
}
