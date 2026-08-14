import {
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type ZoneSchedule } from "@core/types/zone.contracts";
import dayjs from "@core/util/date/dayjs";
import { useTimeFormat } from "@web/auth/state/user-metadata.store";
import { canResizeCalendarToolTarget } from "@web/calendar-tools/calendar-tool.interaction-policy";
import {
  calendarToolActions,
  selectCalendarToolMode,
  selectCalendarToolSelectedZoneId,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";
import { EVENT_COLOR_SLOT_HEX } from "@web/common/styles/theme.util";
import { getTimesLabel } from "@web/common/utils/datetime/web.date.util";
import {
  GRID_MARGIN_LEFT,
  TIMED_EVENT_COLUMN_INSET,
} from "@web/grid/grid.constants";
import { getBusyPeriodPosition } from "@web/grid/layout/event.position";
import {
  type GridMeasurements,
  type GridVisibleDate,
} from "@web/grid/types/grid.types";
import { ZoneFrameHeader, ZoneInlineHeader } from "./ZoneFrameHeader";
import {
  getSnappedZoneMinuteDelta,
  transformZoneSchedule,
  type ZoneGestureKind,
} from "./zone.interaction";
import { type RenderedZone, useZoneMutations } from "./zone.query";
import { zoneEditorActions } from "./zone-editor.store";
import {
  createZoneHeaderLayout,
  ZONE_HEADER_LANE_WIDTH,
  type ZoneHeaderPlacement,
} from "./zone-header.layout";

interface CalendarZoneBlocksProps {
  headerVariant?: "gutter" | "inline";
  measurements: GridMeasurements;
  visibleDates: GridVisibleDate[];
  zones: readonly RenderedZone[];
}

export function CalendarZoneBlocks(props: CalendarZoneBlocksProps) {
  const headerVariant = props.headerVariant ?? "gutter";
  const headerLayout = useMemo(
    () => createZoneHeaderLayout(headerVariant === "gutter" ? props.zones : []),
    [headerVariant, props.zones],
  );

  return props.zones.map((zone) => (
    <CalendarZoneBlock
      headerPlacement={
        headerLayout.placements.get(zone.occurrenceKey) ?? {
          laneOffset: 0,
          laneWidth: ZONE_HEADER_LANE_WIDTH,
        }
      }
      key={zone.occurrenceKey}
      {...props}
      headerVariant={headerVariant}
      zone={zone}
    />
  ));
}

function CalendarZoneBlock({
  measurements,
  headerPlacement,
  headerVariant = "gutter",
  visibleDates,
  zone,
}: Omit<CalendarZoneBlocksProps, "zones"> & {
  headerPlacement: ZoneHeaderPlacement;
  zone: RenderedZone;
}) {
  const timeFormat = useTimeFormat();
  const mode = useCalendarToolStore(selectCalendarToolMode);
  const selectedZoneId = useCalendarToolStore(selectCalendarToolSelectedZoneId);
  const { replace } = useZoneMutations();
  const [previewSchedule, setPreviewSchedule] = useState<ZoneSchedule | null>(
    null,
  );
  const didMoveRef = useRef(false);
  const gestureCleanupRef = useRef<(() => void) | null>(null);
  const schedule = previewSchedule ?? zone.schedule;
  const position = getZonePosition(schedule, measurements, visibleDates);
  const color = EVENT_COLOR_SLOT_HEX[zone.color];
  const isSelected = selectedZoneId === zone.source.id;
  const canResize = canResizeCalendarToolTarget({
    isSelected,
    mode,
    target: "zone",
  });
  const isZonePointerTarget = mode === "zone";
  const style = {
    height: position.height,
    left: position.left,
    top: position.top,
    width: position.width,
    borderColor: color,
    backgroundColor: `color-mix(in srgb, ${color} 13%, transparent)`,
    backgroundImage: `repeating-linear-gradient(135deg, color-mix(in srgb, ${color} 35%, transparent) 0 1px, transparent 1px 7px)`,
  } satisfies CSSProperties;
  const time = getTimesLabel(schedule.start, schedule.end, timeFormat);

  const selectZone = () => {
    calendarToolActions.selectZone(zone.source.id);
    zoneEditorActions.edit(zone.source);
  };

  useEffect(
    () => () => {
      gestureCleanupRef.current?.();
    },
    [],
  );

  const startGesture = (
    event: ReactMouseEvent<HTMLElement>,
    kind: ZoneGestureKind,
  ) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    gestureCleanupRef.current?.();
    calendarToolActions.selectZone(zone.source.id);
    didMoveRef.current = false;

    const origin = { x: event.clientX, y: event.clientY };
    let minuteDelta = 0;
    let dayDelta = 0;
    const sourceColumn = getVisibleDateIndex(
      dayjs(zone.schedule.start),
      visibleDates,
    );

    const onMove = (moveEvent: MouseEvent) => {
      minuteDelta = getSnappedZoneMinuteDelta(
        moveEvent.clientY - origin.y,
        measurements.hourHeight,
      );
      dayDelta =
        kind === "move"
          ? getZoneDayDelta({
              clientX: moveEvent.clientX,
              fallbackDeltaX: moveEvent.clientX - origin.x,
              measurements,
              sourceColumn,
              visibleDates,
              zoneStart: dayjs(zone.schedule.start),
            })
          : 0;
      didMoveRef.current = minuteDelta !== 0 || dayDelta !== 0;
      setPreviewSchedule(
        transformZoneSchedule({
          dayDelta,
          kind,
          minuteDelta,
          schedule: zone.schedule,
        }),
      );
    };

    const cleanup = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      gestureCleanupRef.current = null;
    };

    const onUp = () => {
      cleanup();
      setPreviewSchedule(null);

      if (!didMoveRef.current) {
        selectZone();
        return;
      }

      const sourceSchedule = transformZoneSchedule({
        dayDelta,
        kind,
        minuteDelta,
        schedule: zone.source.schedule,
      });
      replace.mutate({
        id: zone.source.id,
        input: {
          color: zone.source.color,
          recurrence: zone.source.recurrence,
          schedule: sourceSchedule,
          title: zone.source.title,
        },
      });
      window.setTimeout(() => {
        didMoveRef.current = false;
      }, 0);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp, { once: true });
    gestureCleanupRef.current = cleanup;
  };

  const zoneBodyClass = isZonePointerTarget
    ? "pointer-events-auto cursor-move"
    : "pointer-events-none";
  const zoneFrameClass =
    headerVariant === "gutter"
      ? "rounded-r-xs border-y border-r"
      : "rounded-xs border";
  const zoneFillClass =
    headerVariant === "gutter" ? "rounded-r-xs" : "rounded-xs";

  return (
    <div
      className={`pointer-events-none absolute block min-h-3 overflow-visible border-dashed text-left text-xs ${zoneFrameClass}`}
      data-selected={isSelected ? "true" : undefined}
      style={style}
      title={`${zone.title} · ${time}`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${zoneFillClass} ${zoneBodyClass}`}
        onMouseDown={
          isZonePointerTarget
            ? (event) => startGesture(event, "move")
            : undefined
        }
      />
      {headerVariant === "gutter" ? (
        <ZoneFrameHeader
          color={color}
          isInteractive={mode !== "edit"}
          isSelected={isSelected}
          label={zone.title}
          laneOffset={headerPlacement.laneOffset}
          laneWidth={headerPlacement.laneWidth}
          onClick={(event) => {
            event.stopPropagation();
            if (!didMoveRef.current) selectZone();
          }}
          onMouseDown={
            isZonePointerTarget
              ? (event) => startGesture(event, "move")
              : undefined
          }
        />
      ) : (
        <ZoneInlineHeader
          color={color}
          isInteractive={mode !== "edit"}
          isSelected={isSelected}
          label={zone.title}
          onClick={(event) => {
            event.stopPropagation();
            if (!didMoveRef.current) selectZone();
          }}
          onMouseDown={
            isZonePointerTarget
              ? (event) => startGesture(event, "move")
              : undefined
          }
        />
      )}
      {canResize ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-auto absolute inset-x-0 top-0 z-4 h-1 cursor-row-resize"
            onMouseDown={(event) => startGesture(event, "resize-start")}
            role="presentation"
          />
          <div
            aria-hidden="true"
            className="pointer-events-auto absolute inset-x-0 bottom-0 z-4 h-1 cursor-row-resize"
            onMouseDown={(event) => startGesture(event, "resize-end")}
            role="presentation"
          />
        </>
      ) : null}
    </div>
  );
}

function getZoneDayDelta({
  clientX,
  fallbackDeltaX,
  measurements,
  sourceColumn,
  visibleDates,
  zoneStart,
}: {
  clientX: number;
  fallbackDeltaX: number;
  measurements: GridMeasurements;
  sourceColumn: number;
  visibleDates: GridVisibleDate[];
  zoneStart: ReturnType<typeof dayjs>;
}) {
  const mainGridLeft = measurements.mainGrid?.left;
  let targetColumn = sourceColumn;
  if (mainGridLeft !== undefined) {
    const localX =
      clientX -
      mainGridLeft -
      (measurements.gridMarginLeft ?? GRID_MARGIN_LEFT);
    let passedWidth = 0;
    const found = measurements.colWidths.findIndex((width) => {
      passedWidth += width;
      return localX < passedWidth;
    });
    if (found >= 0) targetColumn = found;
  } else {
    const sourceWidth = measurements.colWidths[sourceColumn] ?? 1;
    targetColumn = Math.max(
      0,
      Math.min(
        visibleDates.length - 1,
        sourceColumn + Math.round(fallbackDeltaX / sourceWidth),
      ),
    );
  }

  const targetDate = visibleDates[targetColumn]?.date;
  return targetDate
    ? targetDate.startOf("day").diff(zoneStart.startOf("day"), "day")
    : 0;
}

function getVisibleDateIndex(
  date: ReturnType<typeof dayjs>,
  visibleDates: GridVisibleDate[],
) {
  const index = visibleDates.findIndex(({ date: visibleDate }) =>
    visibleDate.isSame(date, "day"),
  );
  return Math.max(0, index);
}

export function getZonePosition(
  schedule: { start: string; end: string },
  measurements: GridMeasurements,
  visibleDates: GridVisibleDate[],
) {
  const position = getBusyPeriodPosition(schedule, {
    measurements,
    visibleDates,
  });
  const start = dayjs(schedule.start);
  const matchingColumnWidths = visibleDates.flatMap(({ date }, index) =>
    date.isSame(start, "day") ? [measurements.colWidths[index] ?? 0] : [],
  );

  if (matchingColumnWidths.length <= 1) {
    return {
      ...position,
      left: position.left - TIMED_EVENT_COLUMN_INSET,
      width: position.width + TIMED_EVENT_COLUMN_INSET * 2,
    };
  }

  return {
    ...position,
    width: Math.max(
      0,
      matchingColumnWidths.reduce((total, width) => total + width, 0),
    ),
    left: position.left - TIMED_EVENT_COLUMN_INSET,
  };
}
