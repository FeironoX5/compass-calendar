import { type CSSProperties } from "react";
import dayjs from "@core/util/date/dayjs";
import { useTimeFormat } from "@web/auth/state/user-metadata.store";
import { getTimesLabel } from "@web/common/utils/datetime/web.date.util";
import { getBusyPeriodPosition } from "@web/grid/layout/event.position";
import {
  type GridMeasurements,
  type GridVisibleDate,
} from "@web/grid/types/grid.types";
import { type CalendarToolSelection } from "./calendar-tool.store";

interface CalendarToolSelectionBlockProps {
  columnIndex?: number;
  measurements: GridMeasurements;
  selection: CalendarToolSelection;
  visibleDates: GridVisibleDate[];
}

export function CalendarToolSelectionBlock({
  columnIndex,
  measurements,
  selection,
  visibleDates,
}: CalendarToolSelectionBlockProps) {
  const timeFormat = useTimeFormat();
  const position = getBusyPeriodPosition(
    {
      start: selection.start.toISOString(),
      end: selection.end.toISOString(),
    },
    { columnIndex, measurements, visibleDates },
  );
  const durationMinutes = dayjs(selection.end).diff(
    dayjs(selection.start),
    "minute",
  );
  const label =
    selection.kind === "multiselect"
      ? `Select ${formatDuration(durationMinutes)}`
      : "New zone";
  const timeRange = getTimesLabel(
    selection.start.toISOString(),
    selection.end.toISOString(),
    timeFormat,
  );

  const style = {
    height: position.height,
    left: position.left,
    top: position.top,
    width: position.width,
    zIndex: 6,
    ...(selection.kind === "zone"
      ? {
          backgroundColor:
            "color-mix(in srgb, var(--accent) 13%, var(--surface) 72%)",
          backgroundImage:
            "repeating-linear-gradient(135deg, color-mix(in srgb, var(--accent) 38%, transparent) 0 1px, transparent 1px 7px)",
        }
      : {
          backgroundColor: "color-mix(in srgb, var(--accent) 22%, transparent)",
        }),
  } as CSSProperties;

  return (
    <div
      aria-label={label}
      className="pointer-events-none absolute flex min-h-3 select-none items-start justify-end overflow-hidden rounded-xs border border-accent border-dashed px-1.5 py-1 text-text-muted text-xs shadow-sm"
      data-calendar-tool-selection={selection.kind}
      role="status"
      style={style}
    >
      {selection.kind === "zone" ? (
        <span className="flex flex-col items-end text-right">
          <span className="font-semibold text-text">{label}</span>
          <span>{timeRange}</span>
        </span>
      ) : (
        <span className="font-semibold">{label}</span>
      )}
    </div>
  );
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  if (minutes % 60 === 0) return `${minutes / 60}h`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
