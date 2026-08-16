import {
  type Calendar,
  getCalendarCapabilities,
} from "@core/types/calendar.contracts";
import {
  CalendarIdSchema,
  EventIdSchema,
  TimeZoneSchema,
} from "@core/types/domain-primitives";
import { type Event, EventSchema } from "@core/types/event.contracts";
import {
  type CompassMcpDependencies,
  CompassMcpService,
} from "./compass-mcp.service";
import { describe, expect, it, mock } from "bun:test";

const USER_ID = "6a7de1d0404a8072a7dfc514";
const TODOIST_ID = CalendarIdSchema.parse("6a7def3ff9c1fcba778ade25");
const LOG_ID = CalendarIdSchema.parse("6a7def3ff9c1fcba778ade26");
const TIME_ZONE = TimeZoneSchema.parse("Europe/Moscow");

const calendar = (id: Calendar["id"], name: string): Calendar => ({
  id,
  name,
  description: "",
  timeZone: TIME_ZONE,
  foregroundColor: "#000000",
  backgroundColor: "#ffffff",
  provider: "google",
  access: "owner",
  capabilities: getCalendarCapabilities("owner"),
  isPrimary: false,
  isVisible: true,
  isActive: true,
});

const event = (
  id: string,
  calendarId: Calendar["id"],
  start: string,
  end: string,
): Event =>
  EventSchema.parse({
    id: EventIdSchema.parse(id),
    calendarId,
    content: {
      kind: "details",
      title: id,
      description: "",
      location: "",
    },
    schedule: { kind: "timed", start, end, timeZone: TIME_ZONE },
    recurrence: { kind: "single" },
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: null,
  });

const createHarness = ({
  selectedLogId = LOG_ID,
  events = [],
}: {
  selectedLogId?: string;
  events?: Event[];
} = {}) => {
  const createEvent = mock(async (_userId, input) =>
    event(
      "created-event",
      input.calendarId,
      input.schedule.start,
      input.schedule.end,
    ),
  );
  const replaceEvent = mock(async (_userId, eventId, input) =>
    event(eventId, LOG_ID, input.schedule.start, input.schedule.end),
  );
  const deleteEvent = mock(async () => {});
  const beforeWrite = mock(async () => {});
  const listEvents = mock(async () => events);
  const dependencies: CompassMcpDependencies = {
    now: () => new Date("2026-08-15T12:00:00.000Z"),
    getLogCalendarId: async () => selectedLogId,
    listCalendars: async () => [
      calendar(TODOIST_ID, "Todoist"),
      calendar(LOG_ID, "Anything can be selected"),
    ],
    listEvents,
    listZones: async () => [],
    beforeWrite,
    createEvent,
    replaceEvent,
    deleteEvent,
  };
  const service = new CompassMcpService(
    {
      userId: USER_ID,
      timeZone: TIME_ZONE,
      todoistCalendarName: "Todoist",
      logCalendarName: "Log",
    },
    dependencies,
  );

  return {
    service,
    beforeWrite,
    createEvent,
    deleteEvent,
    listEvents,
    replaceEvent,
  };
};

describe("CompassMcpService", () => {
  it("uses the Log calendar selected in Settings and computes the local day", async () => {
    const todoistEvent = event(
      "todoist-event",
      TODOIST_ID,
      "2026-08-15T07:00:00.000Z",
      "2026-08-15T08:00:00.000Z",
    );
    const logEvent = event(
      "log-event",
      LOG_ID,
      "2026-08-15T09:00:00.000Z",
      "2026-08-15T10:00:00.000Z",
    );
    const { service, listEvents } = createHarness({
      events: [todoistEvent, logEvent],
    });

    const result = await service.getDayContext("2026-08-15");

    expect(result.range).toEqual({
      start: "2026-08-14T21:00:00.000Z",
      end: "2026-08-15T21:00:00.000Z",
    });
    expect(result.todoist.events).toEqual([todoistEvent]);
    expect(result.log.events).toEqual([logEvent]);
    expect(listEvents).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ calendarIds: [TODOIST_ID, LOG_ID] }),
    );
  });

  it("forces every create into the selected Log calendar", async () => {
    const { beforeWrite, createEvent, service } = createHarness();

    await service.createLogEntry({
      title: "Worked",
      description: "",
      location: "",
      start: "2026-08-15T09:00:00.000Z",
      end: "2026-08-15T10:00:00.000Z",
    });

    expect(beforeWrite).toHaveBeenCalledTimes(1);
    expect(createEvent).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ calendarId: LOG_ID }),
    );
  });

  it("refuses to update an event returned from Todoist", async () => {
    const todoistEvent = event(
      "todoist-event",
      TODOIST_ID,
      "2026-08-15T09:00:00.000Z",
      "2026-08-15T10:00:00.000Z",
    );
    const { beforeWrite, replaceEvent, service } = createHarness({
      events: [todoistEvent],
    });

    await expect(
      service.updateLogEntry({
        eventId: todoistEvent.id,
        expectedStart: todoistEvent.schedule.start,
        title: "Changed",
        description: "",
        location: "",
        start: todoistEvent.schedule.start,
        end: todoistEvent.schedule.end,
      }),
    ).rejects.toThrow("not found in the Log calendar");
    expect(beforeWrite).not.toHaveBeenCalled();
    expect(replaceEvent).not.toHaveBeenCalled();
  });

  it("fails closed when the selected Log calendar is inactive or missing", async () => {
    const { createEvent, service } = createHarness({
      selectedLogId: "6a7def3ff9c1fcba778ade29",
    });

    await expect(
      service.createLogEntry({
        title: "Worked",
        description: "",
        location: "",
        start: "2026-08-15T09:00:00.000Z",
        end: "2026-08-15T10:00:00.000Z",
      }),
    ).rejects.toThrow("selected in Compass Settings is not active");
    expect(createEvent).not.toHaveBeenCalled();
  });
});
