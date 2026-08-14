import { useCallback, useEffect, useRef } from "react";
import { type CalendarId } from "@core/types/domain-primitives";
import { type Event } from "@core/types/event.contracts";
import dayjs from "@core/util/date/dayjs";
import { type GridEventDraft } from "@web/events/event-draft.types";
import { draftActions } from "@web/events/stores/draft.store";
import { zoneEditorActions } from "@web/zones/zone-editor.store";
import { selectTimedEventIds } from "./calendar-tool.actions";
import {
  type CalendarToolMode,
  type CalendarToolSelection,
  calendarToolActions,
  selectCalendarToolMode,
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
    end: dayjs(draft.values.schedule.end).toDate(),
    kind,
    start: dayjs(draft.values.schedule.start).toDate(),
  };
}

export function useCalendarToolDragBehavior({
  defaultCalendarId,
  events,
  restrictSelectionToCalendar,
}: UseCalendarToolDragBehaviorOptions) {
  const activeModeRef = useRef<Exclude<CalendarToolMode, "edit"> | null>(null);
  const selectedMode = useCalendarToolStore(selectCalendarToolMode);
  const previousModeRef = useRef(selectedMode);

  useEffect(() => {
    if (previousModeRef.current === selectedMode) return;
    previousModeRef.current = selectedMode;
    activeModeRef.current = null;
    calendarToolActions.clearSelection();
  }, [selectedMode]);

  const getActiveMode = useCallback(() => {
    const activeMode = activeModeRef.current;
    if (
      activeMode !== null &&
      useCalendarToolStore.getState().mode !== activeMode
    ) {
      activeModeRef.current = null;
      calendarToolActions.clearSelection();
      return null;
    }
    return activeMode;
  }, []);

  const shouldOverrideDrag = useCallback(() => {
    const mode = useCalendarToolStore.getState().mode;
    calendarToolActions.clearObjectSelection();
    zoneEditorActions.close();
    activeModeRef.current = mode === "edit" ? null : mode;
    return activeModeRef.current !== null;
  }, []);

  const onDragPreview = useCallback(
    (draft: GridEventDraft) => {
      const mode = getActiveMode();
      if (!mode) return;

      const selection = selectionFromDraft(draft, mode, defaultCalendarId);
      if (selection) {
        calendarToolActions.setSelection(selection);
      }
    },
    [defaultCalendarId, getActiveMode],
  );

  const onDragCancel = useCallback(() => {
    activeModeRef.current = null;
    calendarToolActions.clearSelection();
  }, []);

  const onToolClick = useCallback(
    (draft: GridEventDraft) => {
      const mode = getActiveMode();
      activeModeRef.current = null;
      calendarToolActions.clearSelection();
      if (!mode) return;

      if (mode === "multiselect") {
        calendarToolActions.clearObjectSelection();
        draftActions.discard();
        zoneEditorActions.close();
        return;
      }

      calendarToolActions.clearObjectSelection();

      const selection = selectionFromDraft(draft, mode, defaultCalendarId);
      if (selection) {
        zoneEditorActions.create({
          kind: "create",
          start: selection.start,
          end: selection.end,
        });
      }
    },
    [defaultCalendarId, getActiveMode],
  );

  const onDragFinish = useCallback(
    (draft: GridEventDraft) => {
      const mode = getActiveMode();
      activeModeRef.current = null;
      if (!mode) return;

      const selection = selectionFromDraft(draft, mode, defaultCalendarId);
      calendarToolActions.clearSelection();
      if (!selection) return;

      if (selection.kind === "multiselect") {
        calendarToolActions.setSelectedEventIds(
          selectTimedEventIds(events, selection, restrictSelectionToCalendar),
        );
        zoneEditorActions.close();
        return;
      }

      calendarToolActions.clearObjectSelection();
      zoneEditorActions.create({
        kind: "create",
        start: selection.start,
        end: selection.end,
      });
    },
    [defaultCalendarId, events, getActiveMode, restrictSelectionToCalendar],
  );

  return {
    onDragCancel,
    onDragFinish,
    onDragPreview,
    onToolClick,
    resetKey: selectedMode,
    shouldOverrideDrag,
  };
}
