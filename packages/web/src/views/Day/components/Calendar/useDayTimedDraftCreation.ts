import { type CalendarId } from "@core/types/domain-primitives";
import { type Event } from "@core/types/event.contracts";
import { useCalendarToolDragBehavior } from "@web/calendar-tools/useCalendarToolDragBehavior";
import { type GridEventDraft } from "@web/events/event-draft.types";
import { type GridCoordinates } from "@web/grid/hooks/useGridCoordinates";
import { useTimedDraftCreation } from "@web/grid/hooks/useTimedDraftCreation";

export const useDayTimedDraftCreation = ({
  dateCalcs,
  defaultCalendarId,
  events,
  onOpenDraft,
}: {
  dateCalcs: GridCoordinates;
  defaultCalendarId: CalendarId | null;
  events: Event[];
  onOpenDraft: (draft: GridEventDraft) => void;
}) => {
  const toolDragBehavior = useCalendarToolDragBehavior({
    defaultCalendarId,
    events,
    restrictSelectionToCalendar: true,
  });

  return useTimedDraftCreation({
    finishWhenPrimaryButtonReleased: false,
    getStartDate: ({ x, y }) => dateCalcs.getDateByXY(x, y),
    ...toolDragBehavior,
    onFinish: onOpenDraft,
  });
};
