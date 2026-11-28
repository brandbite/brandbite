// @vitest-environment node
// An uploaded picture can be cropped again: the whole picture is kept, each
// crop is a second file named after it, and the editor reads both back from
// the picture's address. A company only ever reaches its own folder.
import { beforeEach, describe, expect, it, vi } from "vitest";

const getToolAccess = vi.fn();
const rateLimit = vi.fn();
const getSignedUrl = vi.fn();
const r2Send = vi.fn();

vi.mock("@/lib/tools/entitlement.server", () => ({ getToolAccess: () => getToolAccess() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: (...args: unknown[]) => rateLimit(...args) }));
vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: (...args: unknown[]) => getSignedUrl(...args),
}));
vi.mock("@/lib/r2", () => ({
  createR2Client: () => ({ send: (...args: unknown[]) => r2Send(...args) }),
  getR2BucketName: () => "bucket",
  getR2PublicBaseUrl: () => "https://media.example.com/",
}));

import { GET as listUploads, POST as startUpload } from "@/app/api/tools/newsletter-image/route";
import { GET as readSource } from "@/app/api/tools/newsletter-image/source/route";
import {
  cutName,
  newsletterCutKey,
  readCutRequest,
  readStoredNewsletterImage,
} from "@/lib/newsletter/images";

const ID = "0b9f6c1e-3a52-4d7b-9c1f-2e8a7d6b5c4a";
const FOLDER = "https://media.example.com/newsletter-images/company-1/";
const PRO = {
  entitlement: { signedIn: true, pro: true, reason: null },
  userId: "user-1",
  companyId: "company-1",
};

const upload = (body: unknown) =>
  startUpload(
    new Request("http://localhost/api/tools/newsletter-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }) as never,
  );
const source = (name: string) =>
  readSource(
    new Request(
      `http://localhost/api/tools/newsletter-image/source?name=${encodeURIComponent(name)}`,
    ) as never,
  );

beforeEach(() => {
  vi.clearAllMocks();
  getToolAccess.mockResolvedValue(PRO);
  rateLimit.mockResolvedValue({ allowed: true });
  getSignedUrl.mockResolvedValue("https://storage.example.com/put?signed=1");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("a crop's name", () => {
  const cut = { shape: "wide" as const, crop: { x: 0.25, y: 0.5, zoom: 1.5 } };

  it("says the shape, where the frame sits and the zoom", () => {
    expect(cutName(cut)).toBe("wide-250-500-150");
    expect(newsletterCutKey("company-1", `${ID}.png`, cut, "image/jpeg")).toBe(
      `newsletter-images/company-1/cuts/${ID}.png.wide-250-500-150.jpg`,
    );
  });

  it("keeps numbers inside what a crop can be", () => {
    expect(cutName({ shape: "square", crop: { x: -4, y: 9, zoom: 40 } })).toBe("square-0-1000-300");
    expect(cutName({ shape: "square", crop: { x: NaN, y: NaN, zoom: NaN } })).toBe(
      "square-500-500-100",
    );
  });

  it("is read back from the picture's address, so the crop opens where it was left", () => {
    expect(readStoredNewsletterImage(`${FOLDER}cuts/${ID}.png.wide-250-500-150.jpg`)).toEqual({
      sourceName: `${ID}.png`,
      originalUrl: `${FOLDER}${ID}.png`,
      cut,
    });
  });

  it("reads a whole uploaded picture as not cropped yet", () => {
    expect(readStoredNewsletterImage(`${FOLDER}${ID}.jpg`)).toEqual({
      sourceName: `${ID}.jpg`,
      originalUrl: `${FOLDER}${ID}.jpg`,
      cut: null,
    });
  });

  it("leaves alone pictures that can't be cropped again", () => {
    for (const url of [
      "https://yourcompany.com/image.jpg",
      "https://brandbite.studio/newsletter/templates/hero.jpg",
      `${FOLDER}${ID}.gif`,
      `${FOLDER}cuts/${ID}.png`,
      `${FOLDER}${ID}.png.wide-250-500-150.jpg`,
      `${FOLDER}cuts/${ID}.png.blob-250-500-150.jpg`,
      `${FOLDER}${ID}.jpg?x=1`,
      "",
    ]) {
      expect(readStoredNewsletterImage(url), url).toBeNull();
    }
  });

  it("is only taken from a request when it is complete", () => {
    expect(readCutRequest({ shape: "wide", x: 0.25, y: 0.5, zoom: 1.5 })).toEqual(cut);
    expect(readCutRequest({ shape: "blob", x: 0.25, y: 0.5, zoom: 1.5 })).toBeNull();
    expect(readCutRequest({ shape: "wide", x: "0.25", y: 0.5, zoom: 1.5 })).toBeNull();
    expect(readCutRequest({ shape: "wide" })).toBeNull();
    expect(readCutRequest(null)).toBeNull();
  });
});

describe("POST /api/tools/newsletter-image for a crop", () => {
  const body = {
    contentType: "image/jpeg",
    sizeBytes: 5000,
    source: `${ID}.png`,
    cut: { shape: "wide", x: 0.25, y: 0.5, zoom: 1.5 },
  };

  it("stores the crop beside its original, in the company's own folder", async () => {
    const res = await upload(body);
    expect(res.status).toBe(200);
    expect((await res.json()).url).toBe(`${FOLDER}cuts/${ID}.png.wide-250-500-150.jpg`);
    expect(getSignedUrl.mock.calls[0][1].input).toMatchObject({
      Bucket: "bucket",
      Key: `newsletter-images/company-1/cuts/${ID}.png.wide-250-500-150.jpg`,
    });
  });

  it("counts crops apart from uploads", async () => {
    await upload(body);
    expect(rateLimit).toHaveBeenCalledWith("newsletter-cut:company-1", {
      limit: 120,
      windowSeconds: 86_400,
    });
  });

  it("refuses a source that could point outside the folder, and a half-described crop", async () => {
    for (const bad of [
      { ...body, source: `../company-2/${ID}.png` },
      { ...body, source: `${ID}.gif` },
      { ...body, source: 7 },
      { ...body, source: undefined },
      { ...body, cut: undefined },
      { ...body, cut: { shape: "wide" } },
      { ...body, contentType: "image/gif" },
    ]) {
      expect((await upload(bad)).status, JSON.stringify(bad)).toBe(400);
    }
    expect(rateLimit).not.toHaveBeenCalled();
    expect(getSignedUrl).not.toHaveBeenCalled();
  });
});

describe("GET /api/tools/newsletter-image", () => {
  it("lists whole pictures only: crops sit one folder down and are left out", async () => {
    r2Send.mockResolvedValue({ Contents: [] });
    expect((await listUploads()).status).toBe(200);
    expect(r2Send.mock.calls[0][0].input).toMatchObject({
      Prefix: "newsletter-images/company-1/",
      Delimiter: "/",
    });
  });
});

describe("GET /api/tools/newsletter-image/source", () => {
  it("hands back the company's own picture as a file", async () => {
    r2Send.mockResolvedValue({
      Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3]) },
    });
    const res = await source(`${ID}.png`);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect(r2Send.mock.calls[0][0].input).toEqual({
      Bucket: "bucket",
      Key: `newsletter-images/company-1/${ID}.png`,
    });
  });

  it("takes a bare file name only, so no other folder can be read", async () => {
    for (const name of [`../company-2/${ID}.png`, `cuts/${ID}.png`, `${ID}.gif`, "notes.txt", ""]) {
      expect((await source(name)).status, name).toBe(400);
    }
    expect(r2Send).not.toHaveBeenCalled();
  });

  it("turns away visitors and companies without a plan", async () => {
    getToolAccess.mockResolvedValue({ ...PRO, userId: null });
    expect((await source(`${ID}.png`)).status).toBe(401);
    getToolAccess.mockResolvedValue({
      ...PRO,
      entitlement: { signedIn: true, pro: false, reason: "noPlan" },
    });
    expect((await source(`${ID}.png`)).status).toBe(403);
    expect(r2Send).not.toHaveBeenCalled();
  });

  it("says so when the picture is gone", async () => {
    r2Send.mockRejectedValue(Object.assign(new Error("missing"), { name: "NoSuchKey" }));
    expect((await source(`${ID}.png`)).status).toBe(404);
  });
});
