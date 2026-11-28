// -----------------------------------------------------------------------------
// @file: scripts/make-tool-card-art.mjs
// @purpose: Turns the tool card artwork the owner supplied (22 transparent
//           PNGs, 1536 x 1024, plus the toolbox unicorn) into the small WebP
//           files the "All tools" page shows. Empty margins are cut off so
//           each picture fills its card; nothing is stretched.
//
//           node scripts/make-tool-card-art.mjs <artwork folder> <unicorn png>
// -----------------------------------------------------------------------------

import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

import sharp from "sharp";

const [artDir, unicorn] = process.argv.slice(2);
if (!artDir || !unicorn) {
  console.error("Usage: node scripts/make-tool-card-art.mjs <artwork folder> <unicorn png>");
  process.exit(1);
}

/** Source file names that differ from the tool's id in lib/tools/registry.ts. */
const RENAMED = { "post-and-ad-preview": "post-preview" };

const out = join(process.cwd(), "public", "tools", "cards");
await mkdir(out, { recursive: true });

for (const file of (await readdir(artDir)).sort()) {
  const match = /^\d+-(.+)\.png$/.exec(file);
  if (!match) continue;
  const id = RENAMED[match[1]] ?? match[1];
  const info = await sharp(join(artDir, file))
    .trim()
    .resize({ width: 720, height: 480, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(join(out, `${id}.webp`));
  console.log(`${id}.webp  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}

const hero = await sharp(unicorn)
  .trim()
  .resize({ height: 520, withoutEnlargement: true })
  .webp({ quality: 90, alphaQuality: 95 })
  .toFile(join(out, "toolbox-unicorn.webp"));
console.log(
  `toolbox-unicorn.webp  ${hero.width}x${hero.height}  ${Math.round(hero.size / 1024)} KB`,
);
