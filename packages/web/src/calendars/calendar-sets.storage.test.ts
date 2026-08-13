import { STORAGE_KEYS } from "@web/common/constants/storage.constants";
import { persistentBrowserStore } from "@web/common/storage/browser-key-value.store";
import { readCalendarSets, writeCalendarSets } from "./calendar-sets.storage";
import { afterEach, describe, expect, it } from "bun:test";

const focusSet = {
  id: "aaaaaaaaaaaaaaaaaaaaaaaa",
  name: "Focus",
  calendarIds: ["bbbbbbbbbbbbbbbbbbbbbbbb"],
} as const;

afterEach(() => {
  persistentBrowserStore.remove(STORAGE_KEYS.CALENDAR_SETS);
});

describe("calendar-sets.storage", () => {
  it("defaults to no saved calendar sets", () => {
    expect(readCalendarSets()).toEqual([]);
  });

  it("round-trips named sets and their visible calendar ids", () => {
    expect(writeCalendarSets([focusSet])).toBe(true);
    expect(readCalendarSets()).toEqual([focusSet]);
  });

  it("removes the storage key when the final set is deleted", () => {
    writeCalendarSets([focusSet]);
    writeCalendarSets([]);

    expect(persistentBrowserStore.get(STORAGE_KEYS.CALENDAR_SETS)).toBeNull();
  });

  it("treats malformed storage as no saved sets", () => {
    persistentBrowserStore.set(STORAGE_KEYS.CALENDAR_SETS, "{not-json");
    expect(readCalendarSets()).toEqual([]);
  });
});
