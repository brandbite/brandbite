// -----------------------------------------------------------------------------
// @file: lib/ai/input-retention.ts
// @purpose: Clears out the pictures customers uploaded as input for an AI tool
//           (background removal, upscaling) once they are 30 days old. An
//           input is only needed while its run is made; the results are other
//           files and are never touched here. Run by the daily maintenance job.
// -----------------------------------------------------------------------------

import "server-only";

import { ListObjectsV2Command } from "@aws-sdk/client-s3";

import { createR2Client, deleteR2Objects, getR2BucketName } from "@/lib/r2";

/** How long an uploaded AI input is kept (decided by the owner, 2026-11-28). */
export const AI_INPUT_KEEP_DAYS = 30;
/** Files removed in one run at most; the rest waits for the next day. */
export const AI_INPUT_DELETE_MAX = 1000;

const AI_INPUT_PREFIX = "ai-inputs/";
/** Exactly the keys the upload route makes (see aiInputKey): nothing else is ever deleted. */
const AI_INPUT_KEY = /^ai-inputs\/[^/]+\/[a-f0-9-]{36}\.(?:png|jpg|webp)$/;

export async function runAiInputRetention(
  now: number = Date.now(),
): Promise<{ checked: number; deleted: number }> {
  const r2 = createR2Client();
  const bucket = getR2BucketName();
  const before = now - AI_INPUT_KEEP_DAYS * 24 * 60 * 60 * 1000;

  const old: string[] = [];
  let checked = 0;
  let token: string | undefined;
  do {
    const page = await r2.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: AI_INPUT_PREFIX,
        ContinuationToken: token,
      }),
    );
    for (const item of page.Contents ?? []) {
      checked += 1;
      // A file without a date is left alone: its age isn't known.
      if (!item.Key || !item.LastModified || !AI_INPUT_KEY.test(item.Key)) continue;
      if (item.LastModified.getTime() < before) old.push(item.Key);
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token && old.length < AI_INPUT_DELETE_MAX);

  const doomed = old.slice(0, AI_INPUT_DELETE_MAX);
  for (let i = 0; i < doomed.length; i += 50) {
    await deleteR2Objects(doomed.slice(i, i + 50));
  }
  return { checked, deleted: doomed.length };
}
