import sharp from "sharp";
import { DomainError } from "@/server/core/errors";

export const MAX_PHOTO_UPLOAD = 256 * 1024;
export const MAX_PHOTO_BYTES = 64 * 1024;
export async function compressProfilePhoto(input: Uint8Array): Promise<Buffer> {
  if (!input.byteLength || input.byteLength > MAX_PHOTO_UPLOAD)
    throw new DomainError("VALIDATION_FAILED", "Upload a prepared image under 256 KiB.");
  try {
    const pipeline = sharp(input, { limitInputPixels: 1024 * 1024, failOn: "warning" });
    const meta = await pipeline.metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1)
      throw new Error("Unsupported image");
    // Default output strips EXIF/GPS; never use keepMetadata/withMetadata here.
    const output = await pipeline
      .rotate()
      .resize(256, 256, { fit: "cover", position: "centre" })
      .webp({ quality: 78, effort: 4 })
      .toBuffer();
    if (output.byteLength > MAX_PHOTO_BYTES) throw new Error("Image too large");
    return output;
  } catch {
    throw new DomainError(
      "VALIDATION_FAILED",
      "Use a valid, still JPEG, PNG or WebP image up to 1 megapixel after preparation.",
    );
  }
}
