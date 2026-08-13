import { z } from "zod/v4";
import {
  CalendarIdSchema,
  DateTimeSchema,
  RRuleSchema,
  TimeZoneSchema,
  ZoneIdSchema,
} from "@core/types/domain-primitives";
import { EventColorSlotSchema } from "@core/types/event-color.contracts";

export const ZoneScheduleSchema = z
  .strictObject({
    kind: z.literal("timed"),
    start: DateTimeSchema,
    end: DateTimeSchema,
    timeZone: TimeZoneSchema,
  })
  .refine(({ start, end }) => Date.parse(end) > Date.parse(start), {
    message: "Zone end must be after start",
    path: ["end"],
  });
export type ZoneSchedule = z.infer<typeof ZoneScheduleSchema>;

export const ZoneRecurrenceSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("single") }),
  z.strictObject({ kind: z.literal("series"), rules: RRuleSchema }),
]);
export type ZoneRecurrence = z.infer<typeof ZoneRecurrenceSchema>;

export const ZoneSchema = z.strictObject({
  id: ZoneIdSchema,
  calendarId: CalendarIdSchema,
  title: z.string().trim().min(1).max(200),
  color: EventColorSlotSchema,
  schedule: ZoneScheduleSchema,
  recurrence: ZoneRecurrenceSchema,
  createdAt: DateTimeSchema,
  updatedAt: DateTimeSchema.nullable(),
});
export type Zone = z.infer<typeof ZoneSchema>;

const ZoneWriteFieldsSchema = z.strictObject({
  calendarId: CalendarIdSchema,
  title: z.string().trim().min(1).max(200),
  color: EventColorSlotSchema,
  schedule: ZoneScheduleSchema,
  recurrence: ZoneRecurrenceSchema,
});

export const CreateZoneInputSchema = ZoneWriteFieldsSchema;
export type CreateZoneInput = z.infer<typeof CreateZoneInputSchema>;

export const ReplaceZoneInputSchema = ZoneWriteFieldsSchema;
export type ReplaceZoneInput = z.infer<typeof ReplaceZoneInputSchema>;

export const ZoneListQuerySchema = z
  .strictObject({ start: DateTimeSchema, end: DateTimeSchema })
  .refine(({ start, end }) => Date.parse(end) > Date.parse(start), {
    message: "Zone range end must be after start",
    path: ["end"],
  });
export type ZoneListQuery = z.infer<typeof ZoneListQuerySchema>;

export const ZoneResponseSchema = z.strictObject({ zone: ZoneSchema });
export const ZoneListResponseSchema = z.strictObject({
  zones: z.array(ZoneSchema),
});
