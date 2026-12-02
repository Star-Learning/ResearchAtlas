export type Locale = "en" | "zh-CN";
export const localeCookie = "atlas-locale";

export function preferredLocale(saved?: string, _languages?: string | null): Locale {
  if (saved === "en" || saved === "zh-CN") return saved;
  return "en";
}
