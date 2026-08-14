import { type Calendar } from "@core/types/calendar.contracts";
import { getDayViewCalendars } from "./dayCalendarColumns.util";
import { describe, expect, it } from "bun:test";

function makeCalendar(overrides: Partial<Calendar> = {}): Calendar {
  return {
    id: "507f1f77bcf86cd799439011" as Calendar["id"],
    name: "Calendar",
    description: "",
    timeZone: null,
    foregroundColor: "#000000",
    backgroundColor: "#ffffff",
    provider: "google",
    access: "owner",
    capabilities: {
      canReadAvailability: true,
      canReadDetails: true,
      canWrite: true,
      canManage: true,
      canWatchEvents: true,
    },
    isPrimary: false,
    isVisible: true,
    isActive: true,
    ...overrides,
  };
}

describe("getDayViewCalendars", () => {
  it("keeps active visible Google calendars", () => {
    const primary = makeCalendar({ isPrimary: true });
    const secondary = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
    });
    expect(getDayViewCalendars([primary, secondary])).toEqual([
      primary,
      secondary,
    ]);
  });

  it("falls back to the primary Google calendar when none are visible", () => {
    const primary = makeCalendar({ isPrimary: true, isVisible: false });
    const secondary = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
      isVisible: false,
    });
    expect(getDayViewCalendars([secondary, primary])).toEqual([primary]);
  });
});
