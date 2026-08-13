import { STORAGE_KEYS } from "@web/common/constants/storage.constants";
import {
  FALLBACK_DEFAULT_VIEW,
  readDefaultView,
  writeDefaultView,
} from "@web/common/storage/default-view.storage";
import { beforeEach, describe, expect, it } from "bun:test";

beforeEach(() => localStorage.removeItem(STORAGE_KEYS.DEFAULT_VIEW));

describe("default view storage", () => {
  it("falls back to Week when no valid preference exists", () => {
    expect(readDefaultView()).toBe(FALLBACK_DEFAULT_VIEW);

    localStorage.setItem(STORAGE_KEYS.DEFAULT_VIEW, "agenda");
    expect(readDefaultView()).toBe(FALLBACK_DEFAULT_VIEW);
  });

  it.each(["day", "week", "life"] as const)("persists and reads %s", (view) => {
    writeDefaultView(view);

    expect(readDefaultView()).toBe(view);
    expect(localStorage.getItem(STORAGE_KEYS.DEFAULT_VIEW)).toBe(view);
  });
});
