import {
  useZoneEditorStore,
  type ZoneEditorState,
} from "@web/zones/zone-editor.store";
import {
  type CalendarToolSelection,
  selectCalendarToolSelection,
  useCalendarToolStore,
} from "./calendar-tool.store";

const selectCreateZoneEditor = (state: ZoneEditorState) =>
  state.kind === "create" ? state : null;

/** Keeps an unsaved zone visible after its drag ends and while its editor is open. */
export function useCalendarToolSelectionPreview(): CalendarToolSelection | null {
  const dragSelection = useCalendarToolStore(selectCalendarToolSelection);
  const createZoneEditor = useZoneEditorStore(selectCreateZoneEditor);

  if (dragSelection) return dragSelection;
  if (!createZoneEditor) return null;

  return {
    calendarId: createZoneEditor.calendarId,
    end: createZoneEditor.end,
    kind: "zone",
    start: createZoneEditor.start,
  };
}
