import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { type CalendarId } from "@core/types/domain-primitives";
import { IS_DEV } from "@web/common/constants/env.constants";
import { draftActions } from "@web/events/stores/draft.store";
import { zoneEditorActions } from "@web/zones/zone-editor.store";

export type CalendarToolMode = "edit" | "multiselect" | "zone";

export interface CalendarToolSelection {
  calendarId: CalendarId | null;
  end: Date;
  kind: Exclude<CalendarToolMode, "edit">;
  start: Date;
}

interface CalendarToolState {
  mode: CalendarToolMode;
  selectedEventIds: readonly string[];
  selection: CalendarToolSelection | null;
}

export const initialCalendarToolState: CalendarToolState = {
  mode: "edit",
  selectedEventIds: [],
  selection: null,
};

export const useCalendarToolStore = create<CalendarToolState>()(
  devtools(() => initialCalendarToolState, {
    name: "compass/calendar-tool",
    enabled: IS_DEV,
  }),
);

export const calendarToolActions = {
  clearSelection: () =>
    useCalendarToolStore.setState({ selection: null }, false, {
      type: "clearSelection",
    }),
  setMode: (mode: CalendarToolMode) => {
    if (useCalendarToolStore.getState().mode === mode) return;

    draftActions.discard();
    zoneEditorActions.close();
    useCalendarToolStore.setState(
      { mode, selectedEventIds: [], selection: null },
      false,
      {
        type: "setMode",
      },
    );
  },
  setSelectedEventIds: (selectedEventIds: readonly string[]) =>
    useCalendarToolStore.setState({ selectedEventIds }, false, {
      type: "setSelectedEventIds",
    }),
  toggleSelectedEventId: (eventId: string) =>
    useCalendarToolStore.setState(
      (state) => ({
        selectedEventIds: state.selectedEventIds.includes(eventId)
          ? state.selectedEventIds.filter(
              (selectedId) => selectedId !== eventId,
            )
          : [...state.selectedEventIds, eventId],
      }),
      false,
      { type: "toggleSelectedEventId" },
    ),
  setSelection: (selection: CalendarToolSelection) =>
    useCalendarToolStore.setState({ selection }, false, {
      type: "setSelection",
    }),
};

export const selectCalendarToolMode = (state: CalendarToolState) => state.mode;
export const selectCalendarToolSelection = (state: CalendarToolState) =>
  state.selection;
export const selectCalendarToolSelectedEventIds = (state: CalendarToolState) =>
  state.selectedEventIds;
