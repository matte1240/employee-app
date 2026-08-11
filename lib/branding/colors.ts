/**
 * Color helpers for the white-label theming system.
 *
 * Customers configure brand colors as plain hex values (`#2563eb`) in their
 * environment. The design tokens in `app/globals.css` are stored as bare HSL
 * triplets (`221.2 83.2% 53.3%`) so Tailwind can wrap them in `hsl(...)`, so we
 * convert between the two here.
 *
 * Everything is defensive on purpose: values come from environment variables
 * that get injected into a `<style>` tag, so anything we cannot parse as a
 * color is dropped rather than passed through.
 */

/** Bare HSL triplet as stored in the CSS custom properties, e.g. `221 83% 53%`. */
export type HslTriplet = string;

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const HSL_TRIPLET_PATTERN = /^\d{1,3}(\.\d+)?\s+\d{1,3}(\.\d+)?%\s+\d{1,3}(\.\d+)?%$/;

function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Expand `#abc` to `aabbcc` and strip the leading `#`. */
function normalizeHex(hex: string): string | null {
  const match = hex.trim().match(HEX_PATTERN);
  if (!match) return null;

  const digits = match[1];
  return digits.length === 3
    ? digits
        .split("")
        .map((c) => c + c)
        .join("")
    : digits;
}

/** Split a normalized 6-digit hex into 0-255 channels. */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;

  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

/**
 * Convert a user-supplied color to the HSL triplet format used by the CSS
 * design tokens. Accepts hex (`#2563eb`, `#25b`) or an already-formatted
 * triplet (`221 83% 53%`), which is passed through untouched.
 *
 * Returns `null` for anything unrecognized so callers can fall back to the
 * built-in default instead of emitting broken CSS.
 */
export function toHslTriplet(value: string | undefined | null): HslTriplet | null {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  // Already a triplet — accept as-is.
  if (HSL_TRIPLET_PATTERN.test(trimmed)) return trimmed;

  const rgb = hexToRgb(trimmed);
  if (!rgb) return null;

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;

  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));

    switch (max) {
      case r:
        hue = ((g - b) / delta) % 6;
        break;
      case g:
        hue = (b - r) / delta + 2;
        break;
      default:
        hue = (r - g) / delta + 4;
    }

    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return `${round(hue)} ${round(saturation * 100)}% ${round(lightness * 100)}%`;
}

/**
 * Pick a foreground (text) color that stays readable on top of `background`.
 *
 * Uses relative luminance per WCAG so that a bright brand color gets dark text
 * and a dark brand color gets light text, instead of forcing every customer to
 * configure the pair by hand.
 */
export function readableForeground(background: string | undefined | null): HslTriplet | null {
  const rgb = hexToRgb(background ?? "");
  if (!rgb) return null;

  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };

  const luminance =
    0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);

  // Threshold chosen so mid-tone brand colors resolve to white text, which is
  // the more common expectation for filled buttons.
  return luminance > 0.45 ? "222.2 47.4% 11.2%" : "0 0% 100%";
}

/**
 * Convert a color to a `#rrggbb` string. Used where a real CSS color (not a
 * token) is required: PWA manifest fields, `<meta name="theme-color">` and
 * HTML emails, none of which can read CSS custom properties.
 */
export function toHexColor(value: string | undefined | null): string | null {
  if (!value) return null;

  const normalized = normalizeHex(value);
  if (normalized) return `#${normalized.toLowerCase()}`;

  // Allow an HSL triplet here too, so a single env var can feed both the CSS
  // tokens and the manifest.
  const trimmed = value.trim();
  if (!HSL_TRIPLET_PATTERN.test(trimmed)) return null;

  const [hueRaw, saturationRaw, lightnessRaw] = trimmed.split(/\s+/);
  const hue = parseFloat(hueRaw);
  const saturation = parseFloat(saturationRaw) / 100;
  const lightness = parseFloat(lightnessRaw) / 100;

  const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - c / 2;

  const segment = Math.floor(hue / 60) % 6;
  const [r, g, b] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][segment];

  const toChannel = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toChannel(r)}${toChannel(g)}${toChannel(b)}`;
}

/**
 * Derive a lighter or darker variant of a color by shifting its lightness.
 * `amount` is in percentage points, positive to lighten.
 */
export function shiftLightness(triplet: HslTriplet, amount: number): HslTriplet {
  if (!HSL_TRIPLET_PATTERN.test(triplet)) return triplet;

  const [hue, saturation, lightness] = triplet.split(/\s+/);
  const shifted = Math.min(100, Math.max(0, parseFloat(lightness) + amount));

  return `${hue} ${saturation} ${round(shifted)}%`;
}
