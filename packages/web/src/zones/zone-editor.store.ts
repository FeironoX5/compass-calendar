import { create } from "zustand";
import { type CalendarId } from "@core/types/domain-primitives";
import { type Zone } from "@core/types/zone.contracts";
import { draftActions } from "@web/events/stores/draft.store";

export type ZoneEditorState =
  | { kind: "closed" }
  | { kind: "create"; calendarId: CalendarId; start: Date; end: Date }
  | { kind: "edit"; zone: Zone };

export const useZoneEditorStore = create<ZoneEditorState>(() => ({
  kind: "closed",
}));

export const zoneEditorActions = {
  close: () => useZoneEditorStore.setState({ kind: "closed" }, true),
  create: (value: Extract<ZoneEditorState, { kind: "create" }>) => {
    draftActions.discard();
    useZoneEditorStore.setState(value, true);
  },
  edit: (zone: Zone) => {
    draftActions.discard();
    useZoneEditorStore.setState({ kind: "edit", zone }, true);
  },
};

export const selectIsZoneEditorOpen = (state: ZoneEditorState) =>
  state.kind !== "closed";
