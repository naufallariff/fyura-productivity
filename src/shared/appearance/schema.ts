import { z } from "zod";
import { DEFAULT_APPEARANCE } from "./model";

export const appearanceFields = z
  .object({
    themeMode: z.enum(["light", "dark", "system"]),
    themeBundle: z.enum(["ocean", "violet", "rose", "sage"]),
    backgroundStyle: z.enum(["aurora", "mist", "solid"]),
    backgroundColor: z.string().regex(/^#[\da-fA-F]{6}$/),
    fontFamily: z.enum(["inter", "system"]),
    fontScale: z.number().int().min(90).max(120),
    density: z.enum(["comfortable", "compact"]),
    reduceMotion: z.boolean(),
    reduceTransparency: z.boolean(),
  })
  .strict();

export function normalizeAppearance(input: unknown) {
  const result = appearanceFields.safeParse(input);
  return result.success ? result.data : { ...DEFAULT_APPEARANCE };
}
