import { act, cleanup, renderHook } from "@testing-library/react";
import { CalendarIdSchema, EventIdSchema } from "@core/types/domain-primitives";
import { createObjectIdString } from "@web/common/utils/id/object-id.util";
import {
  createGridEventDraft,
  timedGridSchedule,
} from "@web/events/grid-event-draft.adapter";
import { useZoneEditorStore } from "@web/zones/zone-editor.store";
import {
  calendarToolActions,
  useCalendarToolStore,
} from "./calendar-tool.store";
import { useCalendarToolDragBehavior } from "./useCalendarToolDragBehavior";
import { afterEach, describe, expect, it } from "bun:test";

afterEach(cleanup);

describe("useCalendarToolDragBehavior", () => {
  const createDraft = (calendarId: ReturnType<typeof CalendarIdSchema.parse>) =>
    createGridEventDraft(
      timedGridSchedule(
        new Date("2026-08-13T09:00:00.000Z"),
        new Date("2026-08-13T10:30:00.000Z"),
      ),
      EventIdSchema.parse(createObjectIdString()),
      calendarId,
    );

  it("previews a zone frame and prevents an old gesture from returning after a tool switch", () => {
    const calendarId = CalendarIdSchema.parse(createObjectIdString());
    const draft = createDraft(calendarId);
    const { result } = renderHook(() =>
      useCalendarToolDragBehavior({
        defaultCalendarId: calendarId,
        events: [],
        restrictSelectionToCalendar: false,
      }),
    );

    act(() => calendarToolActions.setMode("zone"));
    expect(result.current.shouldOverrideDrag()).toBe(true);
    act(() => result.current.onDragPreview(draft));
    expect(useCalendarToolStore.getState().selection).toMatchObject({
      calendarId,
      kind: "zone",
    });

    act(() => calendarToolActions.setMode("multiselect"));
    act(() => {
      result.current.onDragPreview(draft);
      result.current.onDragFinish(draft);
    });

    expect(useCalendarToolStore.getState().selection).toBeNull();
    expect(useZoneEditorStore.getState()).toEqual({ kind: "closed" });
  });

  it("creates a default zone on click and clears multiselect on empty click", () => {
    const calendarId = CalendarIdSchema.parse(createObjectIdString());
    const draft = createDraft(calendarId);
    const { result } = renderHook(() =>
      useCalendarToolDragBehavior({
        defaultCalendarId: calendarId,
        events: [],
        restrictSelectionToCalendar: false,
      }),
    );

    act(() => calendarToolActions.setMode("zone"));
    expect(result.current.shouldOverrideDrag()).toBe(true);
    act(() => result.current.onToolClick(draft));
    expect(useZoneEditorStore.getState()).toMatchObject({
      kind: "create",
      start: new Date("2026-08-13T09:00:00.000Z"),
      end: new Date("2026-08-13T10:30:00.000Z"),
    });

    act(() => calendarToolActions.setMode("multiselect"));
    act(() => calendarToolActions.setSelectedEventIds(["selected-event"]));
    expect(result.current.shouldOverrideDrag()).toBe(true);
    act(() => result.current.onToolClick(draft));
    expect(useCalendarToolStore.getState().selectedEventIds).toEqual([]);
  });
});
