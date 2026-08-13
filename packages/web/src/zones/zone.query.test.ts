import {
  CalendarIdSchema,
  DateTimeSchema,
  ZoneIdSchema,
} from "@core/types/domain-primitives";
import { ZoneListQuerySchema, ZoneSchema } from "@core/types/zone.contracts";
import { expandZones } from "./zone.query";
import { describe, expect, it } from "bun:test";

describe("expandZones", () => {
  it("materializes recurring local zones inside the visible range", () => {
    const zone = ZoneSchema.parse({
      id: ZoneIdSchema.parse("0123456789abcdef01234567"),
      calendarId: CalendarIdSchema.parse("0123456789abcdef76543210"),
      title: "Deep work",
      color: "indigo",
      schedule: {
        kind: "timed",
        start: DateTimeSchema.parse("2026-08-06T09:00:00.000Z"),
        end: DateTimeSchema.parse("2026-08-06T10:00:00.000Z"),
        timeZone: "UTC",
      },
      recurrence: { kind: "series", rules: ["RRULE:FREQ=WEEKLY;BYDAY=TH"] },
      createdAt: DateTimeSchema.parse("2026-08-01T00:00:00.000Z"),
      updatedAt: null,
    });
    const range = ZoneListQuerySchema.parse({
      start: DateTimeSchema.parse("2026-08-13T00:00:00.000Z"),
      end: DateTimeSchema.parse("2026-08-14T00:00:00.000Z"),
    });

    const result = expandZones([zone], range);

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Deep work");
    expect(Date.parse(result[0]?.schedule.start ?? "")).toBe(
      Date.parse("2026-08-13T09:00:00.000Z"),
    );
    expect(result[0]?.source.id).toBe(zone.id);
  });
});
