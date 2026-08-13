import { z } from "zod/v4";
import { STORAGE_KEYS } from "@web/common/constants/storage.constants";
import { persistentBrowserStore } from "@web/common/storage/browser-key-value.store";

const CalendarSetSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(40),
  calendarIds: z.array(z.string().trim().min(1)).readonly(),
});

const CalendarSetsSchema = z.array(CalendarSetSchema).readonly();

export type CalendarSet = z.infer<typeof CalendarSetSchema>;

export function readCalendarSets(): readonly CalendarSet[] {
  const raw = persistentBrowserStore.get(STORAGE_KEYS.CALENDAR_SETS);
  if (!raw) return [];

  try {
    return CalendarSetsSchema.parse(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeCalendarSets(sets: readonly CalendarSet[]): boolean {
  if (sets.length === 0) {
    return persistentBrowserStore.remove(STORAGE_KEYS.CALENDAR_SETS);
  }
  return persistentBrowserStore.set(
    STORAGE_KEYS.CALENDAR_SETS,
    JSON.stringify(sets),
  );
}
