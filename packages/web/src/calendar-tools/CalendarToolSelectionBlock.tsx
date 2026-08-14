import { type CSSProperties } from "react";
import dayjs from "@core/util/date/dayjs";
import { getBusyPeriodPosition } from "@web/grid/layout/event.position";
import {
  type GridMeasurements,
  type GridVisibleDate,
} from "@web/grid/types/grid.types";
import { getZonePosition } from "@web/zones/CalendarZoneBlocks";
import { ZoneFrameHeader, ZoneInlineHeader } from "@web/zones/ZoneFrameHeader";
import { type CalendarToolSelection } from "./calendar-tool.store";

interface CalendarToolSelectionBlockProps {
  columnIndex?: number;
  measurements: GridMeasurements;
  selection: CalendarToolSelection;
  visibleDates: GridVisibleDate[];
  zoneHeaderVariant?: "gutter" | "inline";
}

export function CalendarToolSelectionBlock({
  columnIndex,
  measurements,
  selection,
  visibleDates,
  zoneHeaderVariant = "gutter",
}: CalendarToolSelectionBlockProps) {
  const schedule = {
    start: dayjs(selection.start).toISOString(),
    end: dayjs(selection.end).toISOString(),
  };
  const position =
    selection.kind === "zone"
      ? getZonePosition(schedule, measurements, visibleDates)
      : getBusyPeriodPosition(schedule, {
          columnIndex,
          measurements,
          visibleDates,
        });
  const durationMinutes = dayjs(selection.end).diff(
    dayjs(selection.start),
    "minute",
  );
  const label =
    selection.kind === "multiselect"
      ? `Select ${formatDuration(durationMinutes)}`
      : "New zone";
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
      className={`pointer-events-none absolute min-h-3 select-none text-text-muted text-xs shadow-sm ${
        selection.kind === "zone"
          ? zoneHeaderVariant === "gutter"
            ? "block overflow-visible rounded-r-xs border-accent border-y border-r border-dashed"
            : "block overflow-visible rounded-xs border border-accent border-dashed"
          : "flex items-start justify-end overflow-hidden rounded-xs border border-accent border-dashed px-1.5 py-1"
      }`}
      data-calendar-tool-selection={selection.kind}
      role="status"
      style={style}
    >
      {selection.kind === "zone" && zoneHeaderVariant === "gutter" ? (
        <ZoneFrameHeader
          color="var(--accent)"
          isInteractive={false}
          label={label}
        />
      ) : selection.kind === "zone" ? (
        <ZoneInlineHeader
          color="var(--accent)"
          isInteractive={false}
          label={label}
        />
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
