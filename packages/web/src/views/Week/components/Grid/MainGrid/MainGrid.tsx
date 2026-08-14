import {
  type FC,
  type MutableRefObject,
  type ReactNode,
  type RefCallback,
  useMemo,
} from "react";
import { YEAR_MONTH_DAY_FORMAT } from "@core/constants/date.constants";
import { type Dayjs } from "@core/util/date/dayjs";
import { useCalendarsQuery } from "@web/calendars/calendar.query";
import { useDefaultTargetCalendar } from "@web/calendars/useDefaultTargetCalendar";
import { useWeekEventViewModel } from "@web/events/queries/useWeekEventsQuery";
import { TimedGrid } from "@web/grid/components/TimedGrid";
import { MainGridBusyPeriods } from "@web/views/Week/components/Grid/MainGrid/MainGridBusyPeriods";
import { MainGridEvents } from "@web/views/Week/components/Grid/MainGrid/MainGridEvents";
import { type DateCalcs } from "@web/views/Week/hooks/grid/useDateCalcs";
import { useDragEventSmartScroll } from "@web/views/Week/hooks/grid/useDragEventSmartScroll";
import { type Measurements_Grid } from "@web/views/Week/hooks/grid/useGridLayout";
import { useTimedGridDraftCreation } from "@web/views/Week/hooks/grid/useTimedGridDraftCreation";
import { type WeekProps } from "@web/views/Week/hooks/useWeek";
import { type RenderedZone } from "@web/zones/zone.query";

interface Props {
  children?: (props: MainGridRenderProps) => ReactNode;
  dateCalcs: DateCalcs;
  mainGridElementRef: RefCallback<HTMLElement>;
  mainGridRef: MutableRefObject<HTMLElement | null>;
  measurements: Measurements_Grid;
  today: Dayjs;
  timedColumnsElementRef: RefCallback<HTMLDivElement>;
  weekProps: WeekProps;
  zones?: readonly RenderedZone[];
}

interface MainGridRenderProps {
  onTimedMouseDown: ReturnType<
    typeof useTimedGridDraftCreation
  >["startTimedDraftCreation"];
  timedEventsLayer: ReactNode;
}

export const MainGrid: FC<Props> = ({
  children,
  dateCalcs,
  mainGridElementRef,
  mainGridRef,
  measurements,
  today,
  timedColumnsElementRef,
  weekProps,
  zones = [],
}) => {
  const { component } = weekProps;
  const { weekDays } = component;
  const { data: calendars = [] } = useCalendarsQuery();
  const defaultCalendarId = useDefaultTargetCalendar(calendars)?.id ?? null;
  const { events } = useWeekEventViewModel({
    startOfView: weekProps.query.startOfView,
    endOfView: weekProps.query.endOfView,
  });
  const { startTimedDraftCreation } = useTimedGridDraftCreation({
    dateCalcs,
    defaultCalendarId,
    events,
    weekProps,
  });

  useDragEventSmartScroll(mainGridRef);

  if (children) {
    return (
      <MainGridChildren
        measurements={measurements}
        onTimedMouseDown={startTimedDraftCreation}
        weekProps={weekProps}
        zones={zones}
      >
        {children}
      </MainGridChildren>
    );
  }

  return (
    <MainGridCalendar
      mainGridElementRef={mainGridElementRef}
      measurements={measurements}
      onTimedMouseDown={startTimedDraftCreation}
      timedColumnsElementRef={timedColumnsElementRef}
      today={today}
      weekDays={weekDays}
      weekProps={weekProps}
      zones={zones}
    />
  );
};

interface MainGridChildrenProps {
  children: (props: MainGridRenderProps) => ReactNode;
  measurements: Measurements_Grid;
  onTimedMouseDown: ReturnType<
    typeof useTimedGridDraftCreation
  >["startTimedDraftCreation"];
  weekProps: WeekProps;
  zones: readonly RenderedZone[];
}

const MainGridChildren: FC<MainGridChildrenProps> = ({
  children,
  measurements,
  onTimedMouseDown,
  weekProps,
  zones,
}) => {
  const timedEventsLayer = useMemo(
    () => (
      <>
        <MainGridBusyPeriods
          measurements={measurements}
          weekProps={weekProps}
        />
        <MainGridEvents
          measurements={measurements}
          weekProps={weekProps}
          zones={zones}
        />
      </>
    ),
    [measurements, weekProps, zones],
  );

  return (
    <>
      {children({
        onTimedMouseDown,
        timedEventsLayer,
      })}
    </>
  );
};

interface MainGridCalendarProps {
  mainGridElementRef: RefCallback<HTMLElement>;
  measurements: Measurements_Grid;
  onTimedMouseDown: ReturnType<
    typeof useTimedGridDraftCreation
  >["startTimedDraftCreation"];
  timedColumnsElementRef: RefCallback<HTMLDivElement>;
  today: Dayjs;
  weekDays: Dayjs[];
  weekProps: WeekProps;
  zones: readonly RenderedZone[];
}

const MainGridCalendar: FC<MainGridCalendarProps> = ({
  mainGridElementRef,
  measurements,
  onTimedMouseDown,
  timedColumnsElementRef,
  today,
  weekDays,
  weekProps,
  zones,
}) => {
  const timedEventsLayer = useMemo(
    () => (
      <>
        <MainGridBusyPeriods
          measurements={measurements}
          weekProps={weekProps}
        />
        <MainGridEvents
          measurements={measurements}
          weekProps={weekProps}
          zones={zones}
        />
      </>
    ),
    [measurements, weekProps, zones],
  );

  return (
    <TimedGrid
      eventsLayer={timedEventsLayer}
      gridMarginLeft={measurements.gridMarginLeft}
      onMouseDown={onTimedMouseDown}
      timedColumnsRef={timedColumnsElementRef}
      timedGridRef={mainGridElementRef}
      today={today}
      visibleDates={weekDays.map((date) => ({
        date,
        key: date.format(YEAR_MONTH_DAY_FORMAT),
      }))}
    />
  );
};
