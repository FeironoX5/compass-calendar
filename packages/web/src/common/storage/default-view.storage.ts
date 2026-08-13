import { STORAGE_KEYS } from "@web/common/constants/storage.constants";
import { persistentBrowserStore } from "@web/common/storage/browser-key-value.store";

export type DefaultView = "day" | "week" | "life";

export const FALLBACK_DEFAULT_VIEW: DefaultView = "week";

const isDefaultView = (value: string | null): value is DefaultView =>
  value === "day" || value === "week" || value === "life";

export function readDefaultView(): DefaultView {
  const value = persistentBrowserStore.get(STORAGE_KEYS.DEFAULT_VIEW);
  return isDefaultView(value) ? value : FALLBACK_DEFAULT_VIEW;
}

export function writeDefaultView(view: DefaultView): void {
  persistentBrowserStore.set(STORAGE_KEYS.DEFAULT_VIEW, view);
}
