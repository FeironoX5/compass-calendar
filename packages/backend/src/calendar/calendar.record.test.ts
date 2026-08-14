import { ObjectId } from "bson";
import { ObjectId as MongoObjectId } from "mongodb";
import {
  CalendarRecordSchema,
  CalendarSourceRecordSchema,
  GoogleCalendarSourceRecordSchema,
} from "@backend/calendar/calendar.record";
import { describe, expect, it } from "bun:test";

const baseRecord = () => ({
  _id: new MongoObjectId(),
  userId: new MongoObjectId(),
  name: "Work",
  description: "",
  timeZone: "America/Denver",
  foregroundColor: "#ffffff",
  backgroundColor: "#5b6cff",
  access: "owner" as const,
  isPrimary: false,
  isVisible: true,
  isActive: true,
  source: {
    provider: "google" as const,
    calendarId: "gcal-1",
    etag: "etag-1",
  },
  createdAt: new Date(),
  updatedAt: null,
});

describe("CalendarSourceRecordSchema", () => {
  it("parses a google source", () => {
    const result = GoogleCalendarSourceRecordSchema.safeParse({
      provider: "google",
      calendarId: "gcal-1",
      etag: "etag-1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown keys", () => {
    const result = CalendarSourceRecordSchema.safeParse({
      provider: "google",
      calendarId: "gcal-1",
      etag: "etag-1",
      extra: true,
    });
    expect(result.success).toBe(false);
  });
});

describe("CalendarRecordSchema", () => {
  it("parses a valid google calendar record", () => {
    const result = CalendarRecordSchema.safeParse({
      ...baseRecord(),
      access: "writer",
      source: {
        provider: "google",
        calendarId: "gcal-1",
        etag: "etag-1",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown keys", () => {
    const result = CalendarRecordSchema.safeParse({
      ...baseRecord(),
      extra: "nope",
    });
    expect(result.success).toBe(false);
  });

  it("transforms a 24-hex string _id into an ObjectId instance", () => {
    const hex = new MongoObjectId().toHexString();
    const result = CalendarRecordSchema.safeParse({
      ...baseRecord(),
      _id: hex,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(ObjectId.isValid(result.data._id.toString())).toBe(true);
    }
  });

  it("accepts an ObjectId instance directly for _id", () => {
    const result = CalendarRecordSchema.safeParse(baseRecord());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(ObjectId.isValid(result.data._id.toString())).toBe(true);
    }
  });
});
