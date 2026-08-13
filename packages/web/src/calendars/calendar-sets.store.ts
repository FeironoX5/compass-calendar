import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@web/common/constants/storage.constants";
import {
  createExternalStore,
  subscribeToStorageKey,
} from "@web/common/utils/external-store.util";
import { createObjectIdString } from "@web/common/utils/id/object-id.util";
import {
  type CalendarSet,
  readCalendarSets,
  writeCalendarSets,
} from "./calendar-sets.storage";

const calendarSetsStore = createExternalStore<readonly CalendarSet[]>(
  readCalendarSets(),
);

function refreshFromStorage(): void {
  calendarSetsStore.set(readCalendarSets());
}

export function createCalendarSet(
  name: string,
  calendarIds: readonly string[],
): CalendarSet | null {
  const calendarSet: CalendarSet = {
    id: createObjectIdString(),
    name: name.trim(),
    calendarIds: [...new Set(calendarIds)].sort(),
  };
  const next = [...calendarSetsStore.get(), calendarSet];
  const saved = writeCalendarSets(next);
  if (!saved) return null;

  calendarSetsStore.set(next);
  return calendarSet;
}

export function deleteCalendarSet(calendarSetId: string): boolean {
  const current = calendarSetsStore.get();
  const next = current.filter(
    (calendarSet) => calendarSet.id !== calendarSetId,
  );
  if (next.length === current.length) return true;

  const saved = writeCalendarSets(next);
  if (saved) calendarSetsStore.set(next);
  return saved;
}

function subscribe(onChange: () => void): () => void {
  const unsubscribeStore = calendarSetsStore.subscribe(onChange);
  const unsubscribeStorage = subscribeToStorageKey(
    STORAGE_KEYS.CALENDAR_SETS,
    refreshFromStorage,
  );

  return () => {
    unsubscribeStore();
    unsubscribeStorage();
  };
}

export function useCalendarSets(): readonly CalendarSet[] {
  return useSyncExternalStore(subscribe, calendarSetsStore.get);
}

/** Test-only: resyncs the in-memory store after browser storage is reset. */
export function resetCalendarSetsStoreForTests(): void {
  refreshFromStorage();
}
