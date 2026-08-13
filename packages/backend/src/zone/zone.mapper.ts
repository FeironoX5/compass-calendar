import {
  type CreateZoneInput,
  type ReplaceZoneInput,
  type Zone,
  ZoneSchema,
} from "@core/types/zone.contracts";
import { type ZoneRecord } from "./zone.record";

export const mapZoneRecord = (record: ZoneRecord): Zone =>
  ZoneSchema.parse({
    id: record._id.toHexString(),
    calendarId: record.calendarId.toHexString(),
    title: record.title,
    color: record.color,
    schedule: {
      ...record.schedule,
      start: record.schedule.start.toISOString(),
      end: record.schedule.end.toISOString(),
    },
    recurrence: record.recurrence,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt?.toISOString() ?? null,
  });

export const zoneRecordFields = (
  input: CreateZoneInput | ReplaceZoneInput,
) => ({
  calendarId: input.calendarId,
  title: input.title,
  color: input.color,
  schedule: {
    ...input.schedule,
    start: new Date(input.schedule.start),
    end: new Date(input.schedule.end),
  },
  recurrence: input.recurrence,
});
