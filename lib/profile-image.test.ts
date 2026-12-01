import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { normalizeProfileImage } from "@/lib/profile-image";

describe("normalizeProfileImage", () => {
  it("applies EXIF orientation and removes orientation metadata", async () => {
    const input = await sharp({
      create: {
        width: 40,
        height: 20,
        channels: 3,
        background: "#123456",
      },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const normalized = await normalizeProfileImage(input);
    const metadata = await sharp(normalized).metadata();

    expect(metadata.format).toBe("jpeg");
    expect(metadata.width).toBe(20);
    expect(metadata.height).toBe(40);
    expect(metadata.orientation).toBeUndefined();
  });
});
