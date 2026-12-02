export type Locale = "en" | "zh-CN";
export const localeCookie = "atlas-locale";

export function preferredLocale(saved?: string, languages?: string | null): Locale {
  if (saved === "en" || saved === "zh-CN") return saved;
  const preferences = (languages ?? "").split(",").map((entry) => {
    const [tag, weight] = entry.trim().toLowerCase().split(";");
    return { language: tag.split("-")[0], weight: weight ? Number(weight.trim().replace(/^q=/, "")) : 1 };
  });
  const match = preferences.sort((a, b) => b.weight - a.weight)
    .find(({ language, weight }) => weight > 0 && (language === "zh" || language === "en"));
  return match?.language === "zh" ? "zh-CN" : "en";
}
