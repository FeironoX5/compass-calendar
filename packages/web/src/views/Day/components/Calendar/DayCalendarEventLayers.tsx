import { useMemo } from "react";
import { type CalendarId } from "@core/types/domain-primitives";
import { ZoneListQuerySchema } from "@core/types/zone.contracts";
import { CalendarToolSelectionBlock } from "@web/calendar-tools/CalendarToolSelectionBlock";
import {
  selectCalendarToolMode,
  selectCalendarToolSelectedEventIds,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";
import { useCalendarToolSelectionPreview } from "@web/calendar-tools/useCalendarToolSelectionPreview";
import {
  isGridEventInteractionReadOnly,
  resolveCalendarCardIdentity,
  resolveCalendarFocusColor,
  useCalendarLookup,
} from "@web/calendars/useCalendarLookup";
import {
  ID_GRID_EVENTS_ALLDAY,
  ID_GRID_EVENTS_TIMED,
} from "@web/common/constants/web.constants";
import { type GridEvent } from "@web/common/types/web.event.types";
import { toUTCOffset } from "@web/common/utils/datetime/web.date.util";
import { type GridEventDraft } from "@web/events/event-draft.types";
import { GRID_MARGIN_LEFT } from "@web/grid/grid.constants";
import { createTimedEventLayout } from "@web/grid/layout/timed-deck.layout";
import {
  type GridMeasurements,
  type GridVisibleDate,
} from "@web/grid/types/grid.types";
import { CalendarZoneBlocks } from "@web/zones/CalendarZoneBlocks";
import { useZonesQuery } from "@web/zones/zone.query";
import {
  DayAllDayCalendarEvent,
  DayTimedCalendarEvent,
} from "./DayCalendarEventCards";
import {
  addVisibleDraftEvent,
  getCalendarEventIdSet,
  isActiveDraftEvent,
  isDraftOnlyEvent,
} from "./dayCalendarDraft.util";

interface DayAllDayEventsProps {
  getCalendarColumnIndex: (event: GridEvent) => number;
  draft: GridEventDraft | null;
  events: GridEvent[];
  measurements: GridMeasurements;
  onOpenEvent: (event: GridEvent) => void;
  savedEventIds: Set<string>;
  visibleDates: GridVisibleDate[];
}

interface DayTimedEventsProps {
  calendarColumnIndexById: Map<CalendarId, number>;
  getCalendarColumnIndex: (event: GridEvent) => number;
  isDisplayedEvent: (event: GridEvent) => boolean;
  draft: GridEventDraft | null;
  events: GridEvent[];
  measurements: GridMeasurements;
  onOpenEvent: (event: GridEvent) => void;
  visibleDates: GridVisibleDate[];
}

export const DayCalendarAllDayEventsLayer = ({
  draft,
  events: allDayEvents,
  getCalendarColumnIndex,
  measurements,
  onOpenEvent,
  savedEventIds,
  visibleDates,
}: DayAllDayEventsProps) => {
  // One lookup build for the whole list (packet 08 step 5) - not per card.
  const calendarLookup = useCalendarLookup();

  return (
    <div
      className="relative h-full"
      id={ID_GRID_EVENTS_ALLDAY}
      style={{
        marginLeft: GRID_MARGIN_LEFT,
        width: `calc(100% - ${GRID_MARGIN_LEFT}px)`,
      }}
    >
      {allDayEvents.map((event) => (
        <DayAllDayCalendarEvent
          calendarIdentity={resolveCalendarCardIdentity(calendarLookup, event)}
          columnIndex={getCalendarColumnIndex(event)}
          event={event}
          focusColor={resolveCalendarFocusColor(calendarLookup, event)}
          isActiveDraft={isActiveDraftEvent(event, draft, savedEventIds)}
          isPlaceholder={isDraftOnlyEvent(event, draft, savedEventIds)}
          isReadOnly={isGridEventInteractionReadOnly(calendarLookup, event)}
          key={event._id ?? "all-day-draft"}
          measurements={measurements}
          onOpenEvent={onOpenEvent}
          visibleDates={visibleDates}
        />
      ))}
    </div>
  );
};

export const DayCalendarTimedEventsLayer = ({
  calendarColumnIndexById,
  draft,
  events: timedEvents,
  getCalendarColumnIndex,
  isDisplayedEvent,
  measurements,
  onOpenEvent,
  visibleDates,
}: DayTimedEventsProps) => {
  // One lookup build for the whole list (packet 08 step 5) - not per card.
  const calendarLookup = useCalendarLookup();
  const savedEventIds = useMemo(
    () => getCalendarEventIdSet(timedEvents),
    [timedEvents],
  );
  const toolSelection = useCalendarToolSelectionPreview();
  const toolMode = useCalendarToolStore(selectCalendarToolMode);
  const selectedEventIds = useCalendarToolStore(
    selectCalendarToolSelectedEventIds,
  );
  const selectedEventIdSet = useMemo(
    () => new Set(selectedEventIds),
    [selectedEventIds],
  );
  const firstVisibleDate = visibleDates[0]?.date;
  const zoneRange = ZoneListQuerySchema.parse({
    start: toUTCOffset(firstVisibleDate?.startOf("day") ?? new Date()),
    end: toUTCOffset(
      firstVisibleDate?.add(1, "day").startOf("day") ??
        new Date(Date.now() + 86_400_000),
    ),
  });
  const { data: zones = [] } = useZonesQuery(zoneRange);
  const renderedEvents = useMemo(
    () =>
      addVisibleDraftEvent({
        draft,
        events: timedEvents,
        isAllDay: false,
        visibleDates,
      }).filter(isDisplayedEvent),
    [draft, isDisplayedEvent, timedEvents, visibleDates],
  );
  const timedEventItems = useMemo(() => {
    const eventsByColumn = new Map<number, GridEvent[]>();
    for (const event of renderedEvents) {
      const columnIndex = getCalendarColumnIndex(event);
      const columnEvents = eventsByColumn.get(columnIndex) ?? [];
      columnEvents.push(event);
      eventsByColumn.set(columnIndex, columnEvents);
    }
    return [...eventsByColumn.values()].flatMap(createTimedEventLayout);
  }, [getCalendarColumnIndex, renderedEvents]);

  return (
    <div id={ID_GRID_EVENTS_TIMED}>
      <CalendarZoneBlocks
        measurements={measurements}
        visibleDates={visibleDates}
        zones={zones}
      />
      {toolSelection ? (
        <CalendarToolSelectionBlock
          columnIndex={
            toolSelection.calendarId
              ? (calendarColumnIndexById.get(toolSelection.calendarId) ?? 0)
              : 0
          }
          measurements={measurements}
          selection={toolSelection}
          visibleDates={visibleDates}
        />
      ) : null}
      {timedEventItems.map(({ deckLayout, event }) => (
        <DayTimedCalendarEvent
          calendarIdentity={resolveCalendarCardIdentity(calendarLookup, event)}
          columnIndex={getCalendarColumnIndex(event)}
          deckLayout={deckLayout}
          event={event}
          focusColor={resolveCalendarFocusColor(calendarLookup, event)}
          isActiveDraft={isActiveDraftEvent(event, draft, savedEventIds)}
          isPlaceholder={isDraftOnlyEvent(event, draft, savedEventIds)}
          isPointerInteractionEnabled={toolMode !== "zone"}
          isReadOnly={isGridEventInteractionReadOnly(calendarLookup, event)}
          isSelected={Boolean(event._id && selectedEventIdSet.has(event._id))}
          key={event._id ?? "timed-draft"}
          measurements={measurements}
          onOpenEvent={onOpenEvent}
          visibleDates={visibleDates}
        />
      ))}
    </div>
  );
};
