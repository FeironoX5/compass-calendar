import { DateTimeSchema, ZoneIdSchema } from "@core/types/domain-primitives";
import { CreateZoneInputSchema, ZoneSchema } from "@core/types/zone.contracts";
import { describe, expect, it } from "bun:test";

const fields = {
  title: "Deep work",
  color: "indigo" as const,
  schedule: {
    kind: "timed" as const,
    start: DateTimeSchema.parse("2026-08-14T09:00:00.000Z"),
    end: DateTimeSchema.parse("2026-08-14T11:00:00.000Z"),
    timeZone: "UTC",
  },
  recurrence: { kind: "single" as const },
};

describe("zone contracts", () => {
  it("models zones as user-owned records without a calendar id", () => {
    const input = CreateZoneInputSchema.parse(fields);
    const zone = ZoneSchema.parse({
      ...fields,
      id: ZoneIdSchema.parse("0123456789abcdef01234567"),
      createdAt: DateTimeSchema.parse("2026-08-01T00:00:00.000Z"),
      updatedAt: null,
    });

    expect(input).not.toHaveProperty("calendarId");
    expect(zone).not.toHaveProperty("calendarId");
  });

  it("rejects calendar ownership in zone writes", () => {
    expect(
      CreateZoneInputSchema.safeParse({
        ...fields,
        calendarId: "fedcba987654321001234567",
      }).success,
    ).toBe(false);
  });
});
