// -----------------------------------------------------------------------------
// @file: scripts/make-tool-card-art.mjs
// @purpose: Turns the tool card artwork the owner supplied (22 transparent
//           PNGs, 1536 x 1024, plus the toolbox unicorn) into the small WebP
//           files the "All tools" page shows. Empty margins are cut off so
//           each picture fills its card; nothing is stretched.
//
//           A file named "<n>-<tool>-dark.png" is that tool's picture for the
//           dark theme (saved as "<tool>-dark.webp"); list those tools in
//           TOOL_CARD_DARK_ART in lib/tools/card-art.ts.
//
//           node scripts/make-tool-card-art.mjs <artwork folder> [<unicorn png>]
// -----------------------------------------------------------------------------

import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

import sharp from "sharp";

const [artDir, unicorn] = process.argv.slice(2);
if (!artDir) {
  console.error("Usage: node scripts/make-tool-card-art.mjs <artwork folder> [<unicorn png>]");
  process.exit(1);
}

/** Source file names that differ from the tool's id in lib/tools/registry.ts. */
const RENAMED = {
  "post-and-ad-preview": "post-preview",
  "comments-on-image": "image-comments",
  // The five tools inside the AI Tools page are not registry tools; their cards are "ai-<name>".
  "image-generation": "ai-image-generation",
  copy: "ai-copy",
  "background-removal": "ai-background-removal",
  "design-suggestions": "ai-design-suggestions",
  upscale: "ai-upscale",
};

/**
 * A dark-theme picture with its faint leftover background removed. Those files
 * were redrawn from the originals and can carry a barely visible light veil
 * around the artwork (alpha under a quarter), which shows as a pale rectangle
 * on a dark card. Everything that faint is made fully see-through; the artwork
 * and its edges are untouched.
 */
async function withoutHaze(path) {
  const { data, info } = await sharp(path)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) if (data[i] < 64) data[i] = 0;
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
}

const out = join(process.cwd(), "public", "tools", "cards");
await mkdir(out, { recursive: true });

for (const file of (await readdir(artDir)).sort()) {
  const match = /^\d+-(.+?)(-dark)?\.png$/.exec(file);
  if (!match) continue;
  const id = (RENAMED[match[1]] ?? match[1]) + (match[2] ?? "");
  const info = await (match[2] ? await withoutHaze(join(artDir, file)) : sharp(join(artDir, file)))
    .trim()
    .resize({ width: 720, height: 480, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(join(out, `${id}.webp`));
  console.log(`${id}.webp  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}

if (unicorn) {
  const hero = await sharp(unicorn)
    .trim()
    .resize({ height: 520, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(join(out, "toolbox-unicorn.webp"));
  console.log(
    `toolbox-unicorn.webp  ${hero.width}x${hero.height}  ${Math.round(hero.size / 1024)} KB`,
  );
}
