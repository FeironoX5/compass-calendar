import { z } from "zod/v4";
import { RRuleSchema, TimeZoneSchema } from "@core/types/domain-primitives";
import { EventColorSlotSchema } from "@core/types/event-color.contracts";
import { zObjectId } from "@core/types/type.utils";

const ZoneScheduleRecordSchema = z
  .strictObject({
    kind: z.literal("timed"),
    start: z.date(),
    end: z.date(),
    timeZone: TimeZoneSchema,
  })
  .refine(({ start, end }) => end.getTime() > start.getTime(), {
    message: "Zone end must be after start",
    path: ["end"],
  });

const ZoneRecurrenceRecordSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("single") }),
  z.strictObject({ kind: z.literal("series"), rules: RRuleSchema }),
]);

export const ZoneRecordSchema = z.strictObject({
  _id: zObjectId,
  userId: zObjectId,
  calendarId: zObjectId,
  title: z.string().trim().min(1).max(200),
  color: EventColorSlotSchema,
  schedule: ZoneScheduleRecordSchema,
  recurrence: ZoneRecurrenceRecordSchema,
  createdAt: z.date(),
  updatedAt: z.date().nullable(),
});
export type ZoneRecord = z.infer<typeof ZoneRecordSchema>;
