import sharp from "sharp";
import { expect, it } from "vitest";
import {
  compressProfilePhoto,
  MAX_PHOTO_BYTES,
  MAX_PHOTO_UPLOAD,
} from "@/server/modules/user/photo-image";

it("rewrites an image into a bounded WebP avatar without private metadata", async () => {
  const source = await sharp({
    create: { width: 800, height: 600, channels: 3, background: "#6842f5" },
  })
    .jpeg()
    .withExif({ IFD0: { Artist: "private owner" } })
    .toBuffer();
  const result = await compressProfilePhoto(source);
  const meta = await sharp(result).metadata();
  expect(meta.format).toBe("webp");
  expect([meta.width, meta.height]).toEqual([256, 256]);
  expect(meta.exif).toBeUndefined();
  expect(result.byteLength).toBeLessThanOrEqual(MAX_PHOTO_BYTES);
});
it("rejects malformed, vector and oversized input", async () => {
  await expect(compressProfilePhoto(Buffer.from("not an image"))).rejects.toThrow();
  await expect(
    compressProfilePhoto(
      Buffer.from('<svg width="30" height="30" xmlns="http://www.w3.org/2000/svg"/>'),
    ),
  ).rejects.toThrow();
  await expect(compressProfilePhoto(Buffer.alloc(MAX_PHOTO_UPLOAD + 1))).rejects.toThrow();
});
it("rejects decoded image dimensions above the pixel budget", async () => {
  const source = await sharp({
    create: { width: 1100, height: 1100, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  await expect(compressProfilePhoto(source)).rejects.toThrow();
});
