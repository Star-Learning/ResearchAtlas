import { cookies, headers } from "next/headers";
import { localeCookie, preferredLocale } from "./locale";

export async function requestLocale() {
  const [store, request] = await Promise.all([cookies(), headers()]);
  return preferredLocale(store.get(localeCookie)?.value, request.get("accept-language"));
}
