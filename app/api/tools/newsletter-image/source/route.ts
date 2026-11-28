// -----------------------------------------------------------------------------
// @file: app/api/tools/newsletter-image/source/route.ts
// @purpose: Hands the newsletter editor one of the company's own uploaded
//           pictures as a file, so it can be cut again in the browser. The
//           public asset domain shows the picture but doesn't let a page read
//           its pixels, which cutting needs; this route does, for the
//           company's own folder only.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { GetObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse, type NextRequest } from "next/server";

import { isNewsletterSourceName, newsletterImageFolder } from "@/lib/newsletter/images";
import { createR2Client, getR2BucketName } from "@/lib/r2";
import { getToolAccess } from "@/lib/tools/entitlement.server";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const access = await getToolAccess().catch(() => null);
  if (!access?.userId) return fail(401, "Sign in to change a picture.");
  if (!access.entitlement.pro || !access.companyId) {
    return fail(403, "Image upload is included with a brandbite plan.");
  }
  const name = new URL(req.url).searchParams.get("name");
  // A bare file name, so the key always stays inside the company's own folder.
  if (!isNewsletterSourceName(name)) return fail(400, "That picture can't be opened.");

  try {
    const found = await createR2Client().send(
      new GetObjectCommand({
        Bucket: getR2BucketName(),
        Key: `${newsletterImageFolder(access.companyId)}${name}`,
      }),
    );
    if (!found.Body) return fail(404, "That picture isn't in your company's uploads.");
    const bytes = await found.Body.transformToByteArray();
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": name.endsWith(".png") ? "image/png" : "image/jpeg",
        // An original never changes once uploaded.
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (error) {
    const known = error as {
      name?: string;
      code?: string;
      $metadata?: { httpStatusCode?: number };
    };
    if (known?.name === "NoSuchKey" || known?.$metadata?.httpStatusCode === 404) {
      return fail(404, "That picture isn't in your company's uploads.");
    }
    if (known?.code === "MISSING_ENV") return fail(503, "Image upload isn't set up yet.");
    console.error("[tools/newsletter-image/source] failed", error);
    return fail(500, "That picture couldn't be opened.");
  }
}
