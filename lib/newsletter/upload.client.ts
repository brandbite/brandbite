// -----------------------------------------------------------------------------
// @file: lib/newsletter/upload.client.ts
// @purpose: Uploads a picture for a newsletter from the browser: shrinks it
//           to what an email needs, sends it straight to storage and returns
//           the public address to put in the email.
// -----------------------------------------------------------------------------

import { cropSource, DEFAULT_CROP, limitWidth } from "@/lib/image-tools/fit";
import { renderImage } from "@/lib/image-tools/render";

import {
  cutSize,
  NEWSLETTER_IMAGE_MAX_BYTES,
  NEWSLETTER_IMAGE_MAX_WIDTH,
  NEWSLETTER_IMAGE_SHAPES,
  NEWSLETTER_ORIGINAL_MAX_WIDTH,
  newsletterImageProblem,
  readStoredNewsletterImage,
  type NewsletterImageCut,
  type StoredNewsletterImage,
} from "./images";

/** What the file picker offers. WebP is accepted and stored as PNG or JPG. */
export const NEWSLETTER_UPLOAD_ACCEPT = ["image/png", "image/jpeg", "image/gif", "image/webp"];

/** A picture the company uploaded before. */
export type NewsletterLibraryImage = { url: string; bytes: number; uploadedAt: string };

const UNCUT: NewsletterImageCut = { shape: "original", crop: DEFAULT_CROP };

async function readBitmap(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob);
  } catch {
    throw new Error("That file couldn't be read as an image.");
  }
}

/**
 * The whole picture as a PNG or JPG light enough to store: the file kept so
 * the picture can be cut again later. A see-through picture stays a PNG while
 * some size of it fits; otherwise it becomes a JPG.
 */
async function wholePicture(bitmap: ImageBitmap, photo: boolean): Promise<Blob> {
  const widths = [NEWSLETTER_ORIGINAL_MAX_WIDTH, 1800, NEWSLETTER_IMAGE_MAX_WIDTH];
  for (const format of photo ? (["jpeg"] as const) : (["png", "jpeg"] as const)) {
    for (const maxWidth of widths) {
      const blob = await renderImage(bitmap, {
        ...limitWidth(bitmap.width, bitmap.height, maxWidth),
        mode: "cover",
        format,
        quality: 0.9,
        backdrop: null,
      });
      if (blob.size <= NEWSLETTER_IMAGE_MAX_BYTES) return blob;
    }
  }
  throw new Error("That image is too heavy for an email, even made smaller. Use a simpler one.");
}

/** Store a file and get its public address. `cutOf` marks it as a cut of an uploaded picture. */
async function store(
  blob: Blob,
  cutOf?: { sourceName: string; cut: NewsletterImageCut },
): Promise<string> {
  const problem = newsletterImageProblem({ type: blob.type, size: blob.size });
  if (problem) throw new Error(problem);

  const started = await fetch("/api/tools/newsletter-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contentType: blob.type,
      sizeBytes: blob.size,
      ...(cutOf
        ? { source: cutOf.sourceName, cut: { shape: cutOf.cut.shape, ...cutOf.cut.crop } }
        : {}),
    }),
  });
  const answer = (await started.json().catch(() => null)) as {
    uploadUrl?: string;
    url?: string;
    error?: string;
  } | null;
  if (!started.ok || !answer?.uploadUrl || !answer.url) {
    throw new Error(answer?.error ?? "Could not start the upload.");
  }

  const sent = await fetch(answer.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": blob.type },
    body: blob,
  }).catch(() => null);
  if (!sent?.ok) throw new Error("The upload didn't go through. Try again.");
  return answer.url;
}

/**
 * Cut a stored picture and store the cut; answers with the address to put in
 * the email. A picture left as it is that an email can already carry needs no
 * second file: its own address is the answer.
 */
async function storeCut(
  bitmap: ImageBitmap,
  stored: Pick<StoredNewsletterImage, "sourceName" | "originalUrl">,
  cut: NewsletterImageCut,
): Promise<string> {
  const shape = NEWSLETTER_IMAGE_SHAPES.find((option) => option.id === cut.shape);
  const whole = !shape?.ratio && cut.crop.zoom <= 1;
  if (whole && bitmap.width <= NEWSLETTER_IMAGE_MAX_WIDTH) return stored.originalUrl;

  // The frame the picture is cut to, in the picture's own pixels.
  const ratio = shape?.ratio ?? bitmap.width / bitmap.height;
  const size = cutSize(cropSource(bitmap.width, bitmap.height, 1000, 1000 / ratio, cut.crop));
  const draw = (format: "png" | "jpeg") =>
    renderImage(bitmap, {
      ...size,
      mode: "cover",
      format,
      quality: 0.85,
      backdrop: null,
      crop: cut.crop,
    });
  let blob: Blob;
  if (stored.sourceName.endsWith(".jpg")) blob = await draw("jpeg");
  else {
    // A PNG may be see-through: keep that unless the file comes out too heavy.
    const png = await draw("png");
    blob = png.size <= NEWSLETTER_IMAGE_MAX_BYTES ? png : await draw("jpeg");
  }
  return store(blob, { sourceName: stored.sourceName, cut });
}

/**
 * Upload a picture from the device and get the public address to put in the
 * email. The whole picture is stored once, then the chosen cut of it. Throws
 * with a message for the customer.
 */
export async function uploadNewsletterImage(
  file: File,
  cut: NewsletterImageCut = UNCUT,
): Promise<string> {
  // Redrawing a GIF would lose its animation, so it is stored as it is and never cut.
  if (file.type === "image/gif") return store(file);
  if (!NEWSLETTER_UPLOAD_ACCEPT.includes(file.type)) {
    throw new Error("Choose a PNG, JPG, GIF or WebP image.");
  }
  const bitmap = await readBitmap(file);
  try {
    const url = await store(await wholePicture(bitmap, file.type === "image/jpeg"));
    const stored = readStoredNewsletterImage(url);
    return stored ? await storeCut(bitmap, stored, cut) : url;
  } finally {
    bitmap.close();
  }
}

/** One of the company's uploaded pictures as a file, to cut it again. */
export async function fetchStoredNewsletterImage(stored: StoredNewsletterImage): Promise<Blob> {
  const res = await fetch(
    `/api/tools/newsletter-image/source?name=${encodeURIComponent(stored.sourceName)}`,
  ).catch(() => null);
  if (!res?.ok) {
    const body = (await res?.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "That picture couldn't be opened. Check your connection.");
  }
  return res.blob();
}

/** Cut an uploaded picture another way; answers with the new address for the email. */
export async function recutNewsletterImage(
  original: Blob,
  stored: StoredNewsletterImage,
  cut: NewsletterImageCut,
): Promise<string> {
  const bitmap = await readBitmap(original);
  try {
    return await storeCut(bitmap, stored, cut);
  } finally {
    bitmap.close();
  }
}
