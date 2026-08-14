import { DateTimeSchema } from "@core/types/domain-primitives";
import { type ZoneSchedule } from "@core/types/zone.contracts";
import dayjs from "@core/util/date/dayjs";
import { GRID_TIME_STEP } from "@web/grid/grid.constants";

export type ZoneGestureKind = "move" | "resize-end" | "resize-start";

export function getSnappedZoneMinuteDelta(
  pixelDelta: number,
  hourHeight: number,
) {
  if (hourHeight <= 0) return 0;
  const rawMinutes = (pixelDelta / hourHeight) * 60;
  return Math.round(rawMinutes / GRID_TIME_STEP) * GRID_TIME_STEP;
}

export function transformZoneSchedule({
  dayDelta = 0,
  kind,
  minuteDelta,
  schedule,
}: {
  dayDelta?: number;
  kind: ZoneGestureKind;
  minuteDelta: number;
  schedule: ZoneSchedule;
}): ZoneSchedule {
  const start = dayjs(schedule.start);
  const end = dayjs(schedule.end);

  if (kind === "move") {
    return {
      ...schedule,
      start: DateTimeSchema.parse(
        start.add(dayDelta, "day").add(minuteDelta, "minute").toISOString(),
      ),
      end: DateTimeSchema.parse(
        end.add(dayDelta, "day").add(minuteDelta, "minute").toISOString(),
      ),
    };
  }

  if (kind === "resize-start") {
    const nextStart = start.add(minuteDelta, "minute");
    return {
      ...schedule,
      start: DateTimeSchema.parse(
        (nextStart.isBefore(end.subtract(GRID_TIME_STEP, "minute"))
          ? nextStart
          : end.subtract(GRID_TIME_STEP, "minute")
        ).toISOString(),
      ),
    };
  }

  const nextEnd = end.add(minuteDelta, "minute");
  return {
    ...schedule,
    end: DateTimeSchema.parse(
      (nextEnd.isAfter(start.add(GRID_TIME_STEP, "minute"))
        ? nextEnd
        : start.add(GRID_TIME_STEP, "minute")
      ).toISOString(),
    ),
  };
}
