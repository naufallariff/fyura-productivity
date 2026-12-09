import { DomainError } from "@/server/core/errors";
import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { MAX_PHOTO_UPLOAD } from "@/server/modules/user/photo-image";
import {
  getProfilePhoto,
  saveProfilePhoto,
  removeProfilePhoto,
} from "@/server/modules/user/photo-service";
export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const photo = await getProfilePhoto(userId);
    const hasVersion = new URL(request.url).searchParams.has("v");
    // Versioned avatar URLs carry a fresh UUID per upload, so the browser can cache them privately.
    return new Response(new Uint8Array(photo.data!), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(photo.data!.byteLength),
        "Cache-Control": hasVersion ? "private, max-age=31536000, immutable" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
async function readImage(request: Request) {
  if (!/^image\/(webp|jpeg|png)$/.test(request.headers.get("content-type") ?? ""))
    throw new DomainError("VALIDATION_FAILED", "JPEG, PNG or WebP required.");
  if (Number(request.headers.get("content-length")) > MAX_PHOTO_UPLOAD || !request.body)
    throw new DomainError("VALIDATION_FAILED", "Image exceeds 256 KiB.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > MAX_PHOTO_UPLOAD) {
        await reader.cancel();
        throw new DomainError("VALIDATION_FAILED", "Image exceeds 256 KiB.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}
export async function PUT(request: Request) {
  return handle(request, async (userId) =>
    json(await saveProfilePhoto(userId, await readImage(request))),
  );
}
export async function DELETE(request: Request) {
  return handle(request, async (userId) => json(await removeProfilePhoto(userId)));
}
