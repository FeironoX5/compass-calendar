import { ZoneScheduleSchema } from "@core/types/zone.contracts";
import {
  getSnappedZoneMinuteDelta,
  transformZoneSchedule,
} from "./zone.interaction";
import { describe, expect, it } from "bun:test";

const schedule = ZoneScheduleSchema.parse({
  kind: "timed",
  start: "2026-08-14T09:00:00.000Z",
  end: "2026-08-14T10:00:00.000Z",
  timeZone: "Europe/Moscow",
});

describe("zone timeline interaction", () => {
  it("snaps vertical movement to the calendar step", () => {
    expect(getSnappedZoneMinuteDelta(17, 60)).toBe(15);
    expect(getSnappedZoneMinuteDelta(40, 60)).toBe(45);
  });

  it("moves both edges while preserving duration", () => {
    const moved = transformZoneSchedule({
      dayDelta: 1,
      kind: "move",
      minuteDelta: 30,
      schedule,
    });

    expect(String(moved.start)).toBe("2026-08-15T09:30:00.000Z");
    expect(String(moved.end)).toBe("2026-08-15T10:30:00.000Z");
  });

  it("keeps either resize edge at least one step from the other", () => {
    const resizedStart = transformZoneSchedule({
      kind: "resize-start",
      minuteDelta: 120,
      schedule,
    });
    const resizedEnd = transformZoneSchedule({
      kind: "resize-end",
      minuteDelta: -120,
      schedule,
    });

    expect(String(resizedStart.start)).toBe("2026-08-14T09:45:00.000Z");
    expect(String(resizedEnd.end)).toBe("2026-08-14T09:15:00.000Z");
  });
});
