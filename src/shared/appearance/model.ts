export const DEFAULT_APPEARANCE = {
  themeMode: "light",
  themeBundle: "ocean",
  backgroundStyle: "aurora",
  backgroundColor: "#f6f9ff",
  fontFamily: "inter",
  fontScale: 100,
  density: "comfortable",
  reduceMotion: false,
  reduceTransparency: false,
} as const;

export interface Appearance {
  themeMode: "light" | "dark" | "system";
  themeBundle: "ocean" | "violet" | "rose" | "sage";
  backgroundStyle: "aurora" | "mist" | "solid";
  backgroundColor: string;
  fontFamily: "inter" | "system";
  fontScale: number;
  density: "comfortable" | "compact";
  reduceMotion: boolean;
  reduceTransparency: boolean;
}
export const APPEARANCE_COOKIE = "fyura-appearance";

export function initials(name: string | null | undefined) {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join("")
      .toUpperCase() || "F"
  );
}
