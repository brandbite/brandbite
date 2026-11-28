// @vitest-environment node
// Uploaded AI inputs are deleted after 30 days. The job must never reach a
// file that isn't an AI input, nor one younger than that.
import { beforeEach, describe, expect, it, vi } from "vitest";

const r2Send = vi.fn();
const deleteR2Objects = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/r2", () => ({
  createR2Client: () => ({ send: (...args: unknown[]) => r2Send(...args) }),
  getR2BucketName: () => "bucket",
  deleteR2Objects: (...args: unknown[]) => deleteR2Objects(...args),
}));

import { AI_INPUT_DELETE_MAX, runAiInputRetention } from "@/lib/ai/input-retention";

const NOW = new Date("2026-12-31T06:00:00Z").getTime();
const DAY = 24 * 60 * 60 * 1000;
const ID = "0b9f6c1e-3a52-4d7b-9c1f-2e8a7d6b5c4a";
const file = (key: string, daysOld: number) => ({
  Key: key,
  LastModified: new Date(NOW - daysOld * DAY),
});

beforeEach(() => {
  vi.clearAllMocks();
  deleteR2Objects.mockResolvedValue(undefined);
});

describe("runAiInputRetention", () => {
  it("deletes inputs older than 30 days and keeps younger ones", async () => {
    r2Send.mockResolvedValue({
      Contents: [
        file(`ai-inputs/company-1/${ID}.png`, 31),
        file(`ai-inputs/company-1/${ID}.jpg`, 29),
        file(`ai-inputs/company-2/${ID}.webp`, 200),
      ],
    });
    expect(await runAiInputRetention(NOW)).toEqual({ checked: 3, deleted: 2 });
    expect(deleteR2Objects).toHaveBeenCalledWith([
      `ai-inputs/company-1/${ID}.png`,
      `ai-inputs/company-2/${ID}.webp`,
    ]);
    expect(r2Send.mock.calls[0][0].input).toMatchObject({
      Bucket: "bucket",
      Prefix: "ai-inputs/",
    });
  });

  it("only ever deletes files named the way the upload names them", async () => {
    r2Send.mockResolvedValue({
      Contents: [
        file("ai-inputs/company-1/notes.txt", 90),
        file(`ai-inputs/company-1/deeper/${ID}.png`, 90),
        file(`ai-inputs/${ID}.png`, 90),
        { Key: `ai-inputs/company-1/${ID}.png` }, // no date: age unknown
      ],
    });
    expect(await runAiInputRetention(NOW)).toEqual({ checked: 4, deleted: 0 });
    expect(deleteR2Objects).not.toHaveBeenCalled();
  });

  it("reads every page of the listing, and stops at the limit for one run", async () => {
    r2Send
      .mockResolvedValueOnce({
        Contents: [file(`ai-inputs/company-1/${ID}.png`, 40)],
        IsTruncated: true,
        NextContinuationToken: "next",
      })
      .mockResolvedValueOnce({ Contents: [file(`ai-inputs/company-1/${ID}.jpg`, 40)] });
    expect(await runAiInputRetention(NOW)).toEqual({ checked: 2, deleted: 2 });
    expect(r2Send.mock.calls[1][0].input.ContinuationToken).toBe("next");

    r2Send.mockReset();
    r2Send.mockResolvedValue({
      Contents: Array.from({ length: AI_INPUT_DELETE_MAX + 5 }, () =>
        file(`ai-inputs/company-1/${ID}.png`, 40),
      ),
      IsTruncated: true,
      NextContinuationToken: "more",
    });
    expect((await runAiInputRetention(NOW)).deleted).toBe(AI_INPUT_DELETE_MAX);
    expect(r2Send).toHaveBeenCalledTimes(1);
  });
});
