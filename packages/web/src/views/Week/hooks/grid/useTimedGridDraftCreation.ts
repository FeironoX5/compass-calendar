import { type CalendarId } from "@core/types/domain-primitives";
import { type Event } from "@core/types/event.contracts";
import { useCalendarToolDragBehavior } from "@web/calendar-tools/useCalendarToolDragBehavior";
import { type GridEventDraft } from "@web/events/event-draft.types";
import { draftActions } from "@web/events/stores/draft.store";
import { useTimedDraftCreation } from "@web/grid/hooks/useTimedDraftCreation";
import { type WeekProps } from "../useWeek";
import { type DateCalcs } from "./useDateCalcs";

export const useTimedGridDraftCreation = ({
  dateCalcs,
  defaultCalendarId,
  events,
  weekProps,
}: {
  dateCalcs: DateCalcs;
  defaultCalendarId: CalendarId | null;
  events: Event[];
  weekProps: WeekProps;
}) => {
  const toolDragBehavior = useCalendarToolDragBehavior({
    defaultCalendarId,
    events,
    restrictSelectionToCalendar: false,
  });

  return useTimedDraftCreation({
    getStartDate: ({ x, y }) =>
      dateCalcs.getDateByXY(x, y, weekProps.component.startOfView),
    ...toolDragBehavior,
    onFinish: (draft: GridEventDraft) => {
      draftActions.startGridDraft({ activity: "gridClick", draft });
    },
  });
};
