import { queryOptions, useQuery } from "@tanstack/react-query";
import { type Calendar } from "@core/types/calendar.contracts";
import { CalendarApi } from "@web/api/calendar.api";
import { useSession } from "@web/auth/compass/session/useSession";
import { applyClientVisibility } from "@web/calendars/apply-client-visibility";
import { useHiddenCalendarIds } from "@web/calendars/calendar-visibility.store";

export const calendarQueryKeys = {
  all: ["calendars"] as const,
};

// Unauthenticated mode never calls the API and exposes no calendars. Google
// is the only calendar source. The raw server list here
// never carries client visibility - useCalendarsQuery's `select` overlays it
// on every read, so any writer of this cache (SSE upsert, mutation, test
// seeding) gets correct isVisible for free instead of needing to re-run
// applyClientVisibility itself.
export function calendarsQueryOptions(authenticated: boolean) {
  return queryOptions({
    queryKey: calendarQueryKeys.all,
    queryFn: async (): Promise<Calendar[]> => {
      if (!authenticated) return [];

      return CalendarApi.list();
    },
    staleTime: 60_000,
  });
}

// ~20 call sites read this query. TanStack Query mounts a separate observer
// per useQuery() call site even when they share a queryKey, so a
// useCallback-per-consumer `select` (its previous form) both allocates a new
// function every render AND still runs applyClientVisibility's map+spread
// once per consumer, since each observer only caches against its own last
// select result. Cache the RESULT here, keyed on the (hiddenIds, data)
// reference pair - both are stable across renders until the underlying
// store/query data actually changes (see useHiddenCalendarIds and this
// query's staleTime) - so every consumer on the same versions gets back the
// exact same output array. That stable reference is also what
// useCalendarEventViewModel's memo keys on, so the event pipeline runs once
// per (data, calendars) rather than once per consumer.
const visibilityResultCache = new WeakMap<
  ReadonlySet<string>,
  WeakMap<Calendar[], Calendar[]>
>();

function selectVisibleCalendars(
  calendars: Calendar[],
  hiddenIds: ReadonlySet<string>,
): Calendar[] {
  let byData = visibilityResultCache.get(hiddenIds);
  if (!byData) {
    byData = new WeakMap();
    visibilityResultCache.set(hiddenIds, byData);
  }

  let result = byData.get(calendars);
  if (!result) {
    result = applyClientVisibility(calendars, hiddenIds);
    byData.set(calendars, result);
  }
  return result;
}

export function useCalendarsQuery() {
  const { authenticated } = useSession();
  const hiddenIds = useHiddenCalendarIds();

  return useQuery({
    ...calendarsQueryOptions(authenticated),
    select: (calendars: Calendar[]) =>
      selectVisibleCalendars(calendars, hiddenIds),
  });
}
