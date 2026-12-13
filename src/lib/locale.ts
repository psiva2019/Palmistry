export type AppLocale = "en" | "ta";
export const APP_LOCALE_STORAGE_KEY = "palmistry-language";

export function getAppLocale(): AppLocale {
  const configured = process.env.NEXT_PUBLIC_APP_LOCALE?.trim().toLowerCase();
  return configured === "ta" || configured === "tamil" ? "ta" : "en";
}
