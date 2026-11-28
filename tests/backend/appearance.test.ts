import { describe, expect, it } from "vitest";
import { DEFAULT_APPEARANCE, initials } from "@/shared/appearance/model";
import { normalizeAppearance, appearanceFields } from "@/shared/appearance/schema";
import { preferencesPatch } from "@/server/modules/user/schemas";

describe("appearance boundary", () => {
  it("falls back safely on malformed cookies and rejects CSS injection", () => {
    expect(normalizeAppearance({ themeMode: "unexpected" })).toEqual(DEFAULT_APPEARANCE);
    expect(
      appearanceFields.safeParse({
        ...DEFAULT_APPEARANCE,
        backgroundColor: "red; background:url(https://other.invalid)",
      }).success,
    ).toBe(false);
    expect(preferencesPatch.safeParse({ fontScale: 500 }).success).toBe(false);
    expect(preferencesPatch.safeParse({ backgroundStyle: "url" }).success).toBe(false);
    expect(preferencesPatch.safeParse({ userId: "forged", themeMode: "dark" }).success).toBe(false);
  });
  it("accepts only known preferences and keeps empty patches invalid", () => {
    expect(preferencesPatch.safeParse({}).success).toBe(false);
    expect(
      preferencesPatch.parse({ themeMode: "system", reduceMotion: true, fontScale: 110 }),
    ).toEqual({ themeMode: "system", reduceMotion: true, fontScale: 110 });
  });
  it("produces bounded avatar initials without assuming a display name", () => {
    expect(initials("  Naufal Ariff  ")).toBe("NA");
    expect(initials(null)).toBe("F");
  });
});
