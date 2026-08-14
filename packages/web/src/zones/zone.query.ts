import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type CalendarId, type EventId } from "@core/types/domain-primitives";
import { type Event } from "@core/types/event.contracts";
import {
  type CreateZoneInput,
  type ReplaceZoneInput,
  type Zone,
  type ZoneListQuery,
} from "@core/types/zone.contracts";
import { eventMatchesRange } from "@web/events/queries/event.query.normalize";
import { projectSeriesMaterialization } from "@web/events/recurrence/projectRecurringEdit";
import { ZoneApi } from "./zone.api";

export type RenderedZone = Zone & {
  source: Zone;
  occurrenceKey: string;
};

export const zoneQueryKeys = {
  all: ["zones"] as const,
  definitions: () => ["zones", "definitions"] as const,
  range: (query: ZoneListQuery) => ["zones", "range", query] as const,
};

const zoneAsEvent = (zone: Zone): Event => ({
  id: zone.id as unknown as EventId,
  // Recurrence projection operates on events, but never reads calendarId.
  // Use a local adapter value rather than giving zones calendar ownership.
  calendarId: zone.id as unknown as CalendarId,
  content: {
    kind: "details",
    title: zone.title,
    description: "",
    location: "",
  },
  schedule: zone.schedule,
  recurrence: zone.recurrence,
  createdAt: zone.createdAt,
  updatedAt: zone.updatedAt,
});

export function expandZones(
  zones: readonly Zone[],
  range: ZoneListQuery,
): RenderedZone[] {
  return zones.flatMap((zone) => {
    const event = zoneAsEvent(zone);
    const candidates =
      zone.recurrence.kind === "series"
        ? projectSeriesMaterialization({ base: event, ranges: [range] }).upserts
        : [event];
    return candidates.flatMap((candidate) =>
      candidate.recurrence.kind !== "series" &&
      eventMatchesRange(candidate, range.start, range.end)
        ? [
            {
              ...zone,
              schedule: candidate.schedule as Zone["schedule"],
              source: zone,
              occurrenceKey: candidate.id,
            },
          ]
        : [],
    );
  });
}

export function useZonesQuery(query: ZoneListQuery) {
  return useQuery({
    queryKey: zoneQueryKeys.range(query),
    queryFn: async () => expandZones(await ZoneApi.list(query), query),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: "always",
  });
}

export function useZoneDefinitionsQuery() {
  return useQuery({
    queryKey: zoneQueryKeys.definitions(),
    queryFn: ZoneApi.listAll,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: "always",
  });
}

export function useZoneMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: zoneQueryKeys.all });
  const create = useMutation({
    mutationFn: (input: CreateZoneInput) => ZoneApi.create(input),
    onSuccess: invalidate,
  });
  const replace = useMutation({
    mutationFn: ({ id, input }: { id: Zone["id"]; input: ReplaceZoneInput }) =>
      ZoneApi.replace(id, input),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: Zone["id"]) => ZoneApi.delete(id),
    onSuccess: invalidate,
  });
  return { create, replace, remove };
}
