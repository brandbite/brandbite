// -----------------------------------------------------------------------------
// @file: lib/newsletter/images.ts
// @purpose: Rules for a picture a plan customer uploads for a newsletter:
//           which files, how big, and where they are kept. An email shows a
//           picture only from a public web address, and that address has to
//           keep working for as long as the email sits in someone's inbox, so
//           these files are stored on the public asset domain and are not
//           cleaned up. No server imports; the page and the API share them.
// -----------------------------------------------------------------------------

import { MAX_CROP_ZOOM, type CropAdjust } from "@/lib/image-tools/fit";

/** Types mail apps show, and the extension each is stored under. (No WebP: Outlook on Windows drops it.) */
export const NEWSLETTER_IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
};

export const NEWSLETTER_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
/** Twice the 600 pixel column, so pictures stay sharp on dense screens. */
export const NEWSLETTER_IMAGE_MAX_WIDTH = 1200;
/** Uploads a company can start in a day. */
export const NEWSLETTER_IMAGE_DAILY_LIMIT = 40;

/** What's wrong with a file about to be stored, in words for the customer; null when fine. */
export function newsletterImageProblem(file: { type: string; size: number }): string | null {
  if (!NEWSLETTER_IMAGE_TYPES[file.type]) return "Choose a PNG, JPG or GIF image.";
  if (file.size <= 0) return "That file is empty.";
  if (file.size > NEWSLETTER_IMAGE_MAX_BYTES) {
    return "That image is over 2 MB, too heavy for an email. Use a smaller one.";
  }
  return null;
}

/** The folder that holds all of one company's newsletter pictures. */
export function newsletterImageFolder(companyId: string): string {
  return `newsletter-images/${companyId}/`;
}

/** Where a company's newsletter pictures live. */
export function newsletterImageKey(companyId: string, id: string, contentType: string): string {
  return `${newsletterImageFolder(companyId)}${id}.${NEWSLETTER_IMAGE_TYPES[contentType]}`;
}

/** Pictures shown in a company's library. */
export const NEWSLETTER_LIBRARY_MAX = 120;

/** Shapes a picture can be cut to before it is uploaded; `ratio` is width over height, null keeps its own. */
export const NEWSLETTER_IMAGE_SHAPES = [
  { id: "original", label: "As it is", ratio: null },
  { id: "wide", label: "Wide 2:1", ratio: 2 },
  { id: "screen", label: "16:9", ratio: 16 / 9 },
  { id: "photo", label: "3:2", ratio: 3 / 2 },
  { id: "classic", label: "4:3", ratio: 4 / 3 },
  { id: "square", label: "Square", ratio: 1 },
] as const;
export type NewsletterImageShape = (typeof NEWSLETTER_IMAGE_SHAPES)[number];

/**
 * A picture is kept twice: the whole picture (the "original", what the library
 * shows) and the part an email uses (a "cut"). The cut's file name says which
 * original it came from and how it was cut, so the cut can be changed later
 * without choosing the file again, and the same cut is never stored twice.
 */
export const NEWSLETTER_ORIGINAL_MAX_WIDTH = 2400;
/** Cuts a company can save in a day (changing a cut saves a new one). */
export const NEWSLETTER_CUT_DAILY_LIMIT = 120;

export type NewsletterImageCut = { shape: NewsletterImageShape["id"]; crop: CropAdjust };

const SOURCE_NAME = /^[a-f0-9-]{36}\.(?:png|jpg)$/;

/** A stored original's file name ("<id>.png" or "<id>.jpg"). GIFs are never cut. */
export function isNewsletterSourceName(name: unknown): name is string {
  return typeof name === "string" && SOURCE_NAME.test(name);
}

const whole = (value: number, min: number, max: number, fallback: number) =>
  Math.min(Math.max(Math.round(Number.isFinite(value) ? value : fallback), min), max);

/** "wide-500-250-150": the shape, where the frame sits (in thousandths) and the zoom (in hundredths). */
export function cutName(cut: NewsletterImageCut): string {
  return [
    cut.shape,
    whole(cut.crop.x * 1000, 0, 1000, 500),
    whole(cut.crop.y * 1000, 0, 1000, 500),
    whole(cut.crop.zoom * 100, 100, MAX_CROP_ZOOM * 100, 100),
  ].join("-");
}

/** The cut a request asks for, or null when it isn't one we can store. */
export function readCutRequest(value: unknown): NewsletterImageCut | null {
  const cut = value as { shape?: unknown; x?: unknown; y?: unknown; zoom?: unknown } | null;
  const shape = NEWSLETTER_IMAGE_SHAPES.find((option) => option.id === cut?.shape);
  if (!cut || !shape) return null;
  if (![cut.x, cut.y, cut.zoom].every((n) => typeof n === "number" && Number.isFinite(n))) {
    return null;
  }
  return {
    shape: shape.id,
    crop: { x: cut.x as number, y: cut.y as number, zoom: cut.zoom as number },
  };
}

/** Where a cut of one of a company's originals lives. */
export function newsletterCutKey(
  companyId: string,
  sourceName: string,
  cut: NewsletterImageCut,
  contentType: string,
): string {
  return `${newsletterImageFolder(companyId)}cuts/${sourceName}.${cutName(cut)}.${NEWSLETTER_IMAGE_TYPES[contentType]}`;
}

/** A picture in an email that came from an upload: its original, and how it was cut (null: not cut). */
export type StoredNewsletterImage = {
  sourceName: string;
  originalUrl: string;
  cut: NewsletterImageCut | null;
};

const STORED_URL =
  /^(https:\/\/[^?#]+\/newsletter-images\/[^/?#]+\/)(cuts\/)?([a-f0-9-]{36}\.(?:png|jpg))(?:\.([a-z]+)-(\d{1,4})-(\d{1,4})-(\d{3})\.(?:png|jpg))?$/;

/** Reads a picture's address; null when it isn't an uploaded PNG or JPG (so it can't be cut again). */
export function readStoredNewsletterImage(url: string): StoredNewsletterImage | null {
  const match = STORED_URL.exec(url.trim());
  if (!match) return null;
  const [, folder, inCuts, sourceName, shapeId, x, y, zoom] = match;
  // A cut lives in "cuts/" and carries its numbers; an original has neither.
  if (Boolean(inCuts) !== Boolean(shapeId)) return null;
  const stored = { sourceName, originalUrl: `${folder}${sourceName}` };
  if (!shapeId) return { ...stored, cut: null };
  const shape = NEWSLETTER_IMAGE_SHAPES.find((option) => option.id === shapeId);
  if (!shape) return null;
  return {
    ...stored,
    cut: {
      shape: shape.id,
      crop: {
        x: Math.min(Number(x), 1000) / 1000,
        y: Math.min(Number(y), 1000) / 1000,
        zoom: Math.min(Math.max(Number(zoom) / 100, 1), MAX_CROP_ZOOM),
      },
    },
  };
}

/** The size a cut picture is saved at: no wider than an email needs, never larger than what was cut. */
export function cutSize(cut: { width: number; height: number }): { width: number; height: number } {
  const scale = Math.min(1, NEWSLETTER_IMAGE_MAX_WIDTH / Math.max(1, cut.width));
  return {
    width: Math.max(1, Math.round(cut.width * scale)),
    height: Math.max(1, Math.round(cut.height * scale)),
  };
}
