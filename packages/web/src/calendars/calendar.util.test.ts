import { type Calendar } from "@core/types/calendar.contracts";
import { type GoogleSyncConnectionSummary } from "@core/types/user.types";
import {
  compareCalendars,
  getDefaultTargetCalendar,
  getWritableCalendars,
  groupCalendarsByAccount,
  spansMultipleAccounts,
} from "./calendar.util";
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

describe("getWritableCalendars", () => {
  it("keeps active writable Google calendars", () => {
    const calendar = makeCalendar();
    expect(getWritableCalendars([calendar])).toEqual([calendar]);
  });

  it("excludes inactive, read-only, and reconnect-required calendars", () => {
    const inactive = makeCalendar({ isActive: false });
    const readOnly = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
      capabilities: {
        canReadAvailability: true,
        canReadDetails: true,
        canWrite: false,
        canManage: false,
        canWatchEvents: true,
      },
    });
    const reconnecting = makeCalendar({
      id: "507f1f77bcf86cd799439013" as Calendar["id"],
      accountEmail: "broken@example.com",
    });

    expect(
      getWritableCalendars([inactive, readOnly, reconnecting], {
        reconnectRequiredEmails: ["broken@example.com"],
      }),
    ).toEqual([]);
  });
});

describe("getDefaultTargetCalendar", () => {
  it("uses a writable preferred Google calendar", () => {
    const primary = makeCalendar({ isPrimary: true });
    const preferred = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
    });

    expect(
      getDefaultTargetCalendar([primary, preferred], {
        preferredCalendarId: preferred.id,
      }),
    ).toBe(preferred);
  });

  it("uses the first connected account's healthy primary calendar", () => {
    const older = makeCalendar({
      isPrimary: true,
      accountEmail: "old@example.com",
    });
    const newer = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
      isPrimary: true,
      accountEmail: "new@example.com",
    });

    expect(
      getDefaultTargetCalendar([newer, older], {
        accountEmailOrder: ["old@example.com", "new@example.com"],
      }),
    ).toBe(older);
  });

  it("returns undefined until a writable Google primary exists", () => {
    expect(getDefaultTargetCalendar([])).toBeUndefined();
    expect(getDefaultTargetCalendar([makeCalendar()])).toBeUndefined();
  });
});

describe("calendar ordering and grouping", () => {
  const connection = (accountEmail: string): GoogleSyncConnectionSummary => ({
    id: `connection-${accountEmail}`,
    state: "healthy",
    stateReason: null,
    lastSyncedAt: null,
    lastHealthyAt: null,
    accountEmail,
    connectionState: "HEALTHY",
  });

  it("sorts by connection order, primary status, then name", () => {
    const work = makeCalendar({
      name: "Work",
      accountEmail: "old@example.com",
    });
    const primary = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
      name: "Personal",
      accountEmail: "old@example.com",
      isPrimary: true,
    });
    const newer = makeCalendar({
      id: "507f1f77bcf86cd799439013" as Calendar["id"],
      name: "New",
      accountEmail: "new@example.com",
    });

    expect(
      [newer, work, primary]
        .sort(compareCalendars(["old@example.com", "new@example.com"]))
        .map((calendar) => calendar.name),
    ).toEqual(["Personal", "Work", "New"]);
  });

  it("groups by Google account and keeps missing metadata ungrouped", () => {
    const old = makeCalendar({ accountEmail: "old@example.com" });
    const pendingMetadata = makeCalendar({
      id: "507f1f77bcf86cd799439012" as Calendar["id"],
    });
    const result = groupCalendarsByAccount(
      [pendingMetadata, old],
      [connection("old@example.com")],
    );

    expect(result.groups[0]?.calendars).toEqual([old]);
    expect(result.ungrouped).toEqual([pendingMetadata]);
  });

  it("detects multiple Google accounts", () => {
    expect(
      spansMultipleAccounts([
        makeCalendar({ accountEmail: "a@example.com" }),
        makeCalendar({
          id: "507f1f77bcf86cd799439012" as Calendar["id"],
          accountEmail: "b@example.com",
        }),
      ]),
    ).toBe(true);
  });
});
