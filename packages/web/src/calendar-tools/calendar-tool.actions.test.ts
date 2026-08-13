import {
  type CalendarId,
  DateTimeSchema,
  type EventId,
} from "@core/types/domain-primitives";
import { type Event, EventScheduleSchema } from "@core/types/event.contracts";
import dayjs from "@core/util/date/dayjs";
import { type GridEvent } from "@web/common/types/web.event.types";
import {
  selectTimedEventIds,
  shiftSelectedTimedGridEvents,
} from "./calendar-tool.actions";
import { describe, expect, it } from "bun:test";

const calendarId = "calendar-1" as CalendarId;

function timedEvent({
  id,
  start,
  end,
  selectedCalendarId = calendarId,
}: {
  id: string;
  start: string;
  end: string;
  selectedCalendarId?: CalendarId;
}): Event {
  return {
    id: id as EventId,
    calendarId: selectedCalendarId,
    content: { kind: "details", title: id, description: "" },
    schedule: EventScheduleSchema.parse({
      kind: "timed",
      start,
      end,
      timeZone: "Europe/Moscow",
    }),
    recurrence: { kind: "single" },
    createdAt: DateTimeSchema.parse("2026-08-13T00:00:00.000Z"),
    updatedAt: null,
  };
}

function gridEvent(id: string, startDate: string, endDate: string): GridEvent {
  return {
    _id: id,
    endDate,
    isAllDay: false,
    startDate,
    title: id,
    user: "user-1",
  } as GridEvent;
}

describe("calendar tool actions", () => {
  it("selects every timed event intersecting the dragged range", () => {
    const selected = selectTimedEventIds(
      [
        timedEvent({
          id: "overlaps-start",
          start: "2026-08-13T08:30:00.000Z",
          end: "2026-08-13T09:15:00.000Z",
        }),
        timedEvent({
          id: "inside",
          start: "2026-08-13T09:15:00.000Z",
          end: "2026-08-13T09:45:00.000Z",
        }),
        timedEvent({
          id: "after",
          start: "2026-08-13T10:00:00.000Z",
          end: "2026-08-13T10:30:00.000Z",
        }),
      ],
      {
        calendarId: null,
        kind: "multiselect",
        start: new Date("2026-08-13T09:00:00.000Z"),
        end: new Date("2026-08-13T10:00:00.000Z"),
      },
      false,
    );

    expect(selected).toEqual(["overlaps-start", "inside"]);
  });

  it("restricts a Day-view selection to its calendar column", () => {
    const selected = selectTimedEventIds(
      [
        timedEvent({
          id: "same-calendar",
          start: "2026-08-13T09:15:00.000Z",
          end: "2026-08-13T09:45:00.000Z",
        }),
        timedEvent({
          id: "other-calendar",
          selectedCalendarId: "calendar-2" as CalendarId,
          start: "2026-08-13T09:15:00.000Z",
          end: "2026-08-13T09:45:00.000Z",
        }),
      ],
      {
        calendarId,
        kind: "multiselect",
        start: new Date("2026-08-13T09:00:00.000Z"),
        end: new Date("2026-08-13T10:00:00.000Z"),
      },
      true,
    );

    expect(selected).toEqual(["same-calendar"]);
  });

  it("moves every other selected event by the primary event delay", () => {
    const primary = gridEvent(
      "primary",
      "2026-08-13T09:00:00.000Z",
      "2026-08-13T09:30:00.000Z",
    );
    const secondary = gridEvent(
      "secondary",
      "2026-08-13T10:00:00.000Z",
      "2026-08-13T11:00:00.000Z",
    );
    const shifted = shiftSelectedTimedGridEvents({
      eventsById: new Map([
        ["primary", primary],
        ["secondary", secondary],
      ]),
      movedEvent: {
        ...primary,
        startDate: "2026-08-13T09:45:00.000Z",
        endDate: "2026-08-13T10:15:00.000Z",
      },
      selectedEventIds: ["primary", "secondary"],
      sourceEvent: primary,
    });

    expect(shifted).toHaveLength(1);
    expect(shifted[0]?._id).toBe("secondary");
    expect(dayjs(shifted[0]?.startDate).toISOString()).toBe(
      "2026-08-13T10:45:00.000Z",
    );
    expect(dayjs(shifted[0]?.endDate).toISOString()).toBe(
      "2026-08-13T11:45:00.000Z",
    );
  });
});
