import { useCallback, useRef } from "react";
import { type CalendarId } from "@core/types/domain-primitives";
import { type Event } from "@core/types/event.contracts";
import { type GridEventDraft } from "@web/events/event-draft.types";
import { zoneEditorActions } from "@web/zones/zone-editor.store";
import { selectTimedEventIds } from "./calendar-tool.actions";
import {
  type CalendarToolMode,
  type CalendarToolSelection,
  calendarToolActions,
  useCalendarToolStore,
} from "./calendar-tool.store";

interface UseCalendarToolDragBehaviorOptions {
  defaultCalendarId: CalendarId | null;
  events: Event[];
  restrictSelectionToCalendar: boolean;
}

function selectionFromDraft(
  draft: GridEventDraft,
  kind: Exclude<CalendarToolMode, "edit">,
  defaultCalendarId: CalendarId | null,
): CalendarToolSelection | null {
  if (draft.values.schedule.kind !== "timed") {
    return null;
  }

  return {
    calendarId: draft.values.calendarId ?? defaultCalendarId,
    end: draft.values.schedule.end,
    kind,
    start: draft.values.schedule.start,
  };
}

export function useCalendarToolDragBehavior({
  defaultCalendarId,
  events,
  restrictSelectionToCalendar,
}: UseCalendarToolDragBehaviorOptions) {
  const activeModeRef = useRef<Exclude<CalendarToolMode, "edit"> | null>(null);

  const shouldOverrideDrag = useCallback(() => {
    const mode = useCalendarToolStore.getState().mode;
    activeModeRef.current = mode === "edit" ? null : mode;
    return activeModeRef.current !== null;
  }, []);

  const onDragPreview = useCallback(
    (draft: GridEventDraft) => {
      const mode = activeModeRef.current;
      if (!mode) return;

      const selection = selectionFromDraft(draft, mode, defaultCalendarId);
      if (selection) {
        calendarToolActions.setSelection(selection);
      }
    },
    [defaultCalendarId],
  );

  const onDragCancel = useCallback(() => {
    activeModeRef.current = null;
    calendarToolActions.clearSelection();
  }, []);

  const onDragFinish = useCallback(
    (draft: GridEventDraft) => {
      const mode = activeModeRef.current;
      activeModeRef.current = null;
      if (!mode) return;

      const selection = selectionFromDraft(draft, mode, defaultCalendarId);
      calendarToolActions.clearSelection();
      if (!selection) return;

      if (selection.kind === "multiselect") {
        calendarToolActions.setSelectedEventIds(
          selectTimedEventIds(events, selection, restrictSelectionToCalendar),
        );
        return;
      }

      if (selection.calendarId) {
        zoneEditorActions.create({
          kind: "create",
          calendarId: selection.calendarId,
          start: selection.start,
          end: selection.end,
        });
      }
    },
    [defaultCalendarId, events, restrictSelectionToCalendar],
  );

  return {
    onDragCancel,
    onDragFinish,
    onDragPreview,
    shouldOverrideDrag,
  };
}
