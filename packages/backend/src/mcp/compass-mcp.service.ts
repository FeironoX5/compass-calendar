import { ObjectId } from "mongodb";
import { type Calendar } from "@core/types/calendar.contracts";
import { type Event } from "@core/types/event.contracts";
import {
  type CreateEventInput,
  CreateEventInputSchema,
  type DeleteEventInput,
  DeleteEventInputSchema,
  type EventListQuery,
  EventListQuerySchema,
  type ReplaceEventInput,
  ReplaceEventInputSchema,
} from "@core/types/event-command.contracts";
import { type Zone } from "@core/types/zone.contracts";
import dayjs from "@core/util/date/dayjs";
import { CompassEventRRule } from "@core/util/event/compass.event.rrule";

export type CompassCalendarKind = "todoist" | "log";

export interface CompassMcpSettings {
  userId: string;
  timeZone: string;
  todoistCalendarName: string;
  logCalendarName: string;
}

export interface CompassMcpDependencies {
  now(): Date;
  getLogCalendarId(userId: string): Promise<string | undefined>;
  listCalendars(userId: string): Promise<readonly Calendar[]>;
  listEvents(userId: string, query: EventListQuery): Promise<readonly Event[]>;
  listZones(
    userId: ObjectId,
    query: { start: string; end: string },
  ): Promise<readonly Zone[]>;
  beforeWrite(userId: string): Promise<void>;
  createEvent(userId: string, input: CreateEventInput): Promise<Event>;
  replaceEvent(
    userId: string,
    eventId: string,
    input: ReplaceEventInput,
  ): Promise<Event>;
  deleteEvent(
    userId: string,
    eventId: string,
    input: DeleteEventInput,
  ): Promise<void>;
}

interface CalendarPair {
  todoist: Calendar;
  log: Calendar;
}

interface DayRange {
  date: string;
  start: string;
  end: string;
}

const normalizedName = (value: string): string =>
  value.trim().toLocaleLowerCase();

const eventOverlaps = (
  event: Pick<Event, "schedule">,
  start: string,
  end: string,
): boolean =>
  Date.parse(event.schedule.start) < Date.parse(end) &&
  Date.parse(event.schedule.end) > Date.parse(start);

const zoneOverlaps = (zone: Zone, start: string, end: string): boolean =>
  Date.parse(zone.schedule.start) < Date.parse(end) &&
  Date.parse(zone.schedule.end) > Date.parse(start);

const frameFrom = (zone: Zone, start: Date, end: Date) => ({
  id: `${zone.id}:${start.toISOString()}`,
  sourceZoneId: zone.id,
  title: zone.title,
  color: zone.color,
  start: start.toISOString(),
  end: end.toISOString(),
  timeZone: zone.schedule.timeZone,
  recurring: zone.recurrence.kind === "series",
});

const expandFrames = (zones: readonly Zone[], range: DayRange) =>
  zones.flatMap((zone) => {
    if (zone.recurrence.kind === "single") {
      if (!zoneOverlaps(zone, range.start, range.end)) return [];
      return [
        frameFrom(
          zone,
          new Date(zone.schedule.start),
          new Date(zone.schedule.end),
        ),
      ];
    }

    const durationMs =
      Date.parse(zone.schedule.end) - Date.parse(zone.schedule.start);
    const rule = new CompassEventRRule(
      {
        _id: new ObjectId(zone.id),
        startDate: zone.schedule.start,
        endDate: zone.schedule.end,
        recurrence: { rule: [...zone.recurrence.rules] },
      },
      { tzid: zone.schedule.timeZone },
    );

    return rule
      .all((date) => date.getTime() < Date.parse(range.end))
      .flatMap((start) => {
        const end = new Date(start.getTime() + durationMs);
        if (
          start.getTime() >= Date.parse(range.end) ||
          end.getTime() <= Date.parse(range.start)
        ) {
          return [];
        }
        return [frameFrom(zone, start, end)];
      });
  });

export class CompassMcpService {
  readonly #settings: CompassMcpSettings;
  readonly #dependencies: CompassMcpDependencies;

  constructor(
    settings: CompassMcpSettings,
    dependencies: CompassMcpDependencies,
  ) {
    this.#settings = settings;
    this.#dependencies = dependencies;
  }

  async getDayContext(date?: string) {
    const range = this.#dayRange(date);
    const calendars = await this.#calendars();
    const query = EventListQuerySchema.parse({
      kind: "range",
      start: range.start,
      end: range.end,
      calendarIds: [calendars.todoist.id, calendars.log.id],
    });

    const [events, zones] = await Promise.all([
      this.#dependencies.listEvents(this.#settings.userId, query),
      this.#dependencies.listZones(new ObjectId(this.#settings.userId), {
        start: range.start,
        end: range.end,
      }),
    ]);

    return {
      date: range.date,
      timeZone: this.#settings.timeZone,
      range: { start: range.start, end: range.end },
      frames: expandFrames(zones, range),
      todoist: {
        calendarId: calendars.todoist.id,
        events: events.filter(
          (event) => event.calendarId === calendars.todoist.id,
        ),
      },
      log: {
        calendarId: calendars.log.id,
        events: events.filter((event) => event.calendarId === calendars.log.id),
      },
    };
  }

  async getCalendarEvents(input: {
    calendar: CompassCalendarKind;
    start: string;
    end: string;
  }) {
    const calendars = await this.#calendars();
    const selected = calendars[input.calendar];
    const query = EventListQuerySchema.parse({
      kind: "range",
      start: input.start,
      end: input.end,
      calendarIds: [selected.id],
    });

    return {
      calendar: input.calendar,
      calendarId: selected.id,
      events: await this.#dependencies.listEvents(this.#settings.userId, query),
    };
  }

  async createLogEntry(input: {
    title: string;
    description: string;
    location: string;
    start: string;
    end: string;
  }) {
    const calendars = await this.#calendars();
    await this.#dependencies.beforeWrite(this.#settings.userId);
    const command = CreateEventInputSchema.parse({
      calendarId: calendars.log.id,
      content: {
        kind: "details",
        title: input.title,
        description: input.description,
        location: input.location,
      },
      schedule: {
        kind: "timed",
        start: input.start,
        end: input.end,
        timeZone: this.#settings.timeZone,
      },
      recurrence: { kind: "single" },
    });

    return this.#dependencies.createEvent(this.#settings.userId, command);
  }

  async updateLogEntry(input: {
    eventId: string;
    expectedStart: string;
    title: string;
    description: string;
    location: string;
    start: string;
    end: string;
  }) {
    await this.#assertStandaloneLogEvent(input.eventId, input.expectedStart);
    await this.#dependencies.beforeWrite(this.#settings.userId);
    const command = ReplaceEventInputSchema.parse({
      content: {
        kind: "details",
        title: input.title,
        description: input.description,
        location: input.location,
      },
      schedule: {
        kind: "timed",
        start: input.start,
        end: input.end,
        timeZone: this.#settings.timeZone,
      },
      recurrence: { kind: "preserve" },
      scope: "this",
    });

    return this.#dependencies.replaceEvent(
      this.#settings.userId,
      input.eventId,
      command,
    );
  }

  async deleteLogEntry(input: { eventId: string; expectedStart: string }) {
    await this.#assertStandaloneLogEvent(input.eventId, input.expectedStart);
    await this.#dependencies.beforeWrite(this.#settings.userId);
    await this.#dependencies.deleteEvent(
      this.#settings.userId,
      input.eventId,
      DeleteEventInputSchema.parse({ scope: "this" }),
    );
    return { deleted: true, eventId: input.eventId };
  }

  #dayRange(date?: string): DayRange {
    const selectedDate =
      date ??
      dayjs(this.#dependencies.now())
        .tz(this.#settings.timeZone)
        .format("YYYY-MM-DD");
    const start = dayjs.tz(selectedDate, "YYYY-MM-DD", this.#settings.timeZone);
    if (!start.isValid() || start.format("YYYY-MM-DD") !== selectedDate) {
      throw new Error("Date must use YYYY-MM-DD");
    }

    return {
      date: selectedDate,
      start: start.toISOString(),
      end: start.add(1, "day").toISOString(),
    };
  }

  async #calendars(): Promise<CalendarPair> {
    const [calendars, selectedLogCalendarId] = await Promise.all([
      this.#dependencies.listCalendars(this.#settings.userId),
      this.#dependencies.getLogCalendarId(this.#settings.userId),
    ]);
    const findUnique = (name: string): Calendar => {
      const matches = calendars.filter(
        (calendar) =>
          calendar.isActive &&
          normalizedName(calendar.name) === normalizedName(name),
      );
      if (matches.length !== 1) {
        throw new Error(
          `Expected one active Compass calendar named ${JSON.stringify(name)}, found ${matches.length}`,
        );
      }
      return matches[0]!;
    };

    const todoist = findUnique(this.#settings.todoistCalendarName);
    const log = selectedLogCalendarId
      ? calendars.find(
          (calendar) =>
            calendar.isActive && calendar.id === selectedLogCalendarId,
        )
      : findUnique(this.#settings.logCalendarName);
    if (!log) {
      throw new Error(
        "The Log calendar selected in Compass Settings is not active",
      );
    }
    if (todoist.id === log.id) {
      throw new Error("Todoist and Log calendars must be different");
    }
    if (!todoist.capabilities.canReadDetails) {
      throw new Error("Todoist calendar does not permit event reads");
    }
    if (!log.capabilities.canReadDetails || !log.capabilities.canWrite) {
      throw new Error("Log calendar must permit event reads and writes");
    }

    return { todoist, log };
  }

  async #assertStandaloneLogEvent(
    eventId: string,
    expectedStart: string,
  ): Promise<void> {
    const calendars = await this.#calendars();
    const center = dayjs(expectedStart);
    const query = EventListQuerySchema.parse({
      kind: "range",
      start: center.subtract(1, "day").toISOString(),
      end: center.add(1, "day").toISOString(),
      calendarIds: [calendars.log.id],
    });
    const events = await this.#dependencies.listEvents(
      this.#settings.userId,
      query,
    );
    const event = events.find((candidate) => candidate.id === eventId);
    if (!event || event.calendarId !== calendars.log.id) {
      throw new Error("Event was not found in the Log calendar");
    }
    if (event.schedule.start !== expectedStart) {
      throw new Error(
        "Log event changed since it was read; refresh before writing",
      );
    }
    if (event.recurrence.kind !== "single") {
      throw new Error("DJ only edits standalone Log entries");
    }
    if (!eventOverlaps(event, query.start, query.end)) {
      throw new Error("Log event is outside the verification range");
    }
  }
}
