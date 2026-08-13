import { type CSSProperties } from "react";
import { type CalendarId } from "@core/types/domain-primitives";
import dayjs from "@core/util/date/dayjs";
import { EVENT_COLOR_SLOT_HEX } from "@web/common/styles/theme.util";
import { getBusyPeriodPosition } from "@web/grid/layout/event.position";
import {
  type GridMeasurements,
  type GridVisibleDate,
} from "@web/grid/types/grid.types";
import { type RenderedZone } from "./zone.query";
import { zoneEditorActions } from "./zone-editor.store";

interface CalendarZoneBlocksProps {
  calendarColumnIndexById?: Map<CalendarId, number>;
  measurements: GridMeasurements;
  visibleDates: GridVisibleDate[];
  zones: readonly RenderedZone[];
}

export function CalendarZoneBlocks({
  calendarColumnIndexById,
  measurements,
  visibleDates,
  zones,
}: CalendarZoneBlocksProps) {
  return zones.map((zone) => {
    const columnIndex = calendarColumnIndexById?.get(zone.calendarId);
    if (calendarColumnIndexById && columnIndex === undefined) return null;
    const position = getBusyPeriodPosition(zone.schedule, {
      columnIndex,
      measurements,
      visibleDates,
    });
    const color = EVENT_COLOR_SLOT_HEX[zone.color];
    const style = {
      height: position.height,
      left: position.left,
      top: position.top,
      width: position.width,
      zIndex: 0,
      borderColor: color,
      backgroundColor: `color-mix(in srgb, ${color} 13%, transparent)`,
      backgroundImage: `repeating-linear-gradient(135deg, color-mix(in srgb, ${color} 35%, transparent) 0 1px, transparent 1px 7px)`,
    } satisfies CSSProperties;
    const time = `${dayjs(zone.schedule.start).format("HH:mm")}–${dayjs(zone.schedule.end).format("HH:mm")}`;

    return (
      <button
        aria-label={`Zone: ${zone.title}, ${time}`}
        className="absolute flex min-h-3 cursor-pointer flex-col items-end overflow-hidden rounded-xs border border-dashed px-1.5 py-1 text-right text-xs hover:brightness-110 focus-visible:outline-2 focus-visible:outline-accent"
        key={zone.occurrenceKey}
        onClick={(event) => {
          event.stopPropagation();
          zoneEditorActions.edit(zone.source);
        }}
        style={style}
        type="button"
      >
        <span className="line-clamp-2 font-semibold text-text">
          {zone.title}
        </span>
        <span className="text-text-muted">{time}</span>
      </button>
    );
  });
}
