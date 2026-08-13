import { type Event } from "@core/types/event.contracts";
import dayjs from "@core/util/date/dayjs";
import { type GridEvent } from "@web/common/types/web.event.types";
import { type CalendarToolSelection } from "./calendar-tool.store";

export function selectTimedEventIds(
  events: Event[],
  selection: CalendarToolSelection,
  restrictToCalendar: boolean,
): string[] {
  const selectionStart = dayjs(selection.start);
  const selectionEnd = dayjs(selection.end);

  if (
    selection.kind !== "multiselect" ||
    !selectionEnd.isAfter(selectionStart)
  ) {
    return [];
  }

  return events.flatMap((event) => {
    if (
      event.schedule.kind !== "timed" ||
      (restrictToCalendar &&
        selection.calendarId !== null &&
        event.calendarId !== selection.calendarId)
    ) {
      return [];
    }

    const eventStart = dayjs(event.schedule.start);
    const eventEnd = dayjs(event.schedule.end);
    if (
      !eventStart.isBefore(selectionEnd) ||
      !eventEnd.isAfter(selectionStart)
    ) {
      return [];
    }

    return [event.id];
  });
}

export function shiftSelectedTimedGridEvents({
  eventsById,
  movedEvent,
  selectedEventIds,
  sourceEvent,
}: {
  eventsById: ReadonlyMap<string, GridEvent>;
  movedEvent: GridEvent;
  selectedEventIds: readonly string[];
  sourceEvent: GridEvent;
}): GridEvent[] {
  if (movedEvent.isAllDay || sourceEvent.isAllDay) return [];

  const delayMilliseconds = dayjs(movedEvent.startDate).diff(
    dayjs(sourceEvent.startDate),
  );
  if (delayMilliseconds === 0) return [];

  return selectedEventIds.flatMap((eventId) => {
    if (eventId === sourceEvent._id) return [];

    const event = eventsById.get(eventId);
    if (!event || event.isAllDay) return [];

    return [
      {
        ...event,
        calendarId: movedEvent.calendarId ?? event.calendarId,
        startDate: dayjs(event.startDate)
          .add(delayMilliseconds, "millisecond")
          .toISOString(),
        endDate: dayjs(event.endDate)
          .add(delayMilliseconds, "millisecond")
          .toISOString(),
      },
    ];
  });
}
