#!/usr/bin/env node
/**
 * Generate every derived brand asset from one source logo.
 *
 * A customer drops their logo into `public/branding/` (SVG preferred, or a
 * large square PNG) and runs `npm run brand:icons`. This produces the favicons,
 * PWA icons and email logos the app expects, so nobody has to export a dozen
 * sizes by hand.
 *
 * Usage:
 *   npm run brand:icons
 *   npm run brand:icons -- --source public/branding/my-logo.svg
 *   npm run brand:icons -- --source logo.svg --dark-source logo-dark.svg
 *
 * Options:
 *   --source        Source mark for light backgrounds (default: public/branding/logo-mark.svg)
 *   --dark-source   Source mark for dark backgrounds  (default: public/branding/logo-mark-dark.svg)
 *   --out           Output directory                  (default: public/branding)
 *   --background    Padding color behind the icon, e.g. "#ffffff" (default: transparent)
 */
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const PWA_SIZES = [192, 256, 384, 512];
const FAVICON_SIZE = 64;
const APPLE_TOUCH_SIZE = 180;
const EMAIL_LOGO_SIZE = 360;

/** Render SVG sources at a high density so upscaled output stays sharp. */
const SVG_DENSITY = 512;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const current = argv[i];
    if (!current.startsWith("--")) continue;

    const key = current.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = true;
    }
  }
  return args;
}

function resolveBackground(value) {
  if (!value || value === "transparent") {
    return { r: 0, g: 0, b: 0, alpha: 0 };
  }

  const hex = value.replace("#", "");
  const expanded =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;

  if (!/^[0-9a-f]{6}$/i.test(expanded)) {
    throw new Error(`Invalid --background color: ${value}`);
  }

  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
    alpha: 1,
  };
}

function load(source, size) {
  return sharp(source, { density: SVG_DENSITY }).resize(size, size, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
}

async function renderSquare(source, size, outFile, background) {
  await sharp(source, { density: SVG_DENSITY })
    .resize(size, size, { fit: "contain", background })
    .flatten(background.alpha === 1 ? { background } : false)
    .png()
    .toFile(outFile);

  console.log(`  ✓ ${path.relative(process.cwd(), outFile)} (${size}×${size})`);
}

/**
 * Recolor a logo to solid white, keeping its alpha channel. Email headers sit
 * on a filled brand-colored band where the normal logo would disappear.
 */
async function renderWhiteSilhouette(source, size, outFile) {
  const { data, info } = await load(source, size)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += info.channels) {
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
  }

  await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .png()
    .toFile(outFile);

  console.log(`  ✓ ${path.relative(process.cwd(), outFile)} (white silhouette)`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  const source = path.resolve(args.source ?? "public/branding/logo-mark.svg");
  const darkSource = path.resolve(args["dark-source"] ?? args.source ?? "public/branding/logo-mark-dark.svg");
  const outDir = path.resolve(args.out ?? "public/branding");
  const background = resolveBackground(args.background);

  if (!existsSync(source)) {
    console.error(`✖ Source logo not found: ${source}`);
    console.error("  Pass one with --source, e.g. npm run brand:icons -- --source public/branding/my-logo.svg");
    process.exit(1);
  }

  const hasDarkVariant = existsSync(darkSource);
  if (!hasDarkVariant) {
    console.warn(`! Dark source not found (${path.relative(process.cwd(), darkSource)}), reusing the light logo.`);
  }
  const darkInput = hasDarkVariant ? darkSource : source;

  await mkdir(outDir, { recursive: true });

  console.log(`\nGenerating brand assets from ${path.relative(process.cwd(), source)}\n`);

  console.log("PWA icons:");
  for (const size of PWA_SIZES) {
    await renderSquare(source, size, path.join(outDir, `icon-${size}.png`), background);
    await renderSquare(darkInput, size, path.join(outDir, `icon-${size}-dark.png`), background);
  }

  console.log("\nFavicons:");
  await renderSquare(source, FAVICON_SIZE, path.join(outDir, "favicon.png"), background);
  await renderSquare(darkInput, FAVICON_SIZE, path.join(outDir, "favicon-dark.png"), background);

  console.log("\nApple touch icon:");
  // iOS ignores transparency and composites on black, so always flatten to white
  // unless the caller asked for a specific background.
  await renderSquare(
    source,
    APPLE_TOUCH_SIZE,
    path.join(outDir, "apple-touch-icon.png"),
    background.alpha === 1 ? background : { r: 255, g: 255, b: 255, alpha: 1 },
  );

  console.log("\nEmail logos:");
  await renderSquare(source, EMAIL_LOGO_SIZE, path.join(outDir, "logo-email.png"), background);
  await renderWhiteSilhouette(source, EMAIL_LOGO_SIZE, path.join(outDir, "logo-email-white.png"));

  console.log("\nDone. Point BRAND_LOGO_* / BRAND_ICON_* at these files if you changed the output directory.\n");
}

main().catch((error) => {
  console.error("✖ Failed to generate brand assets:", error);
  process.exit(1);
});
