import { getBranding } from "../branding/config";

/**
 * Branding values used by the HTML email templates.
 *
 * Emails cannot read CSS custom properties, so colors are resolved to literal
 * hex here. The logo is referenced by `cid:` because it is attached to the
 * message (see `emailLogoAttachments` in `lib/email.ts`) rather than linked,
 * which keeps it visible in clients that block remote images.
 */
export type EmailBrand = {
  appName: string;
  companyName: string;
  logoWidth: number;
  footer: string;
  supportEmail: string;
  colors: {
    /** Brand color for headers with no status meaning of their own. */
    header: string;
    headerText: string;
    button: string;
    buttonText: string;
  };
};

export function emailBrand(): EmailBrand {
  const { appName, companyName, logos, email } = getBranding();

  return {
    appName,
    companyName,
    logoWidth: logos.emailWidth,
    footer: email.footer,
    supportEmail: email.supportEmail,
    colors: email.colors,
  };
}

/**
 * The logo image for the colored header band.
 *
 * Uses the white silhouette variant, which stays legible on any brand color.
 */
export function emailLogoTag(brand: EmailBrand): string {
  return `<img src="cid:logo-white" alt="${brand.companyName}" width="${brand.logoWidth}" style="display:block; max-width:${brand.logoWidth}px; height:auto; margin:0 auto 12px auto;" />`;
}
