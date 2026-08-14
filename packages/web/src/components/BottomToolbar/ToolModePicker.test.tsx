import userEvent from "@testing-library/user-event";
import { CalendarIdSchema, EventIdSchema } from "@core/types/domain-primitives";
import {
  cleanup,
  render,
  screen,
  within,
} from "@web/__tests__/__mocks__/mock.render";
import {
  calendarToolActions,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";
import { createObjectIdString } from "@web/common/utils/id/object-id.util";
import {
  createGridEventDraft,
  timedGridSchedule,
} from "@web/events/grid-event-draft.adapter";
import { draftActions, useDraftStore } from "@web/events/stores/draft.store";
import { useZoneEditorStore } from "@web/zones/zone-editor.store";
import { ToolModePicker } from "./ToolModePicker";
import { afterEach, describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

afterEach(() => {
  cleanup();
});

describe("ToolModePicker", () => {
  it("groups icon-only event and zone creation tools", () => {
    render(<ToolModePicker />);

    expect(
      screen.getByRole("group", { name: "Calendar tools" }),
    ).toBeInTheDocument();
    const createTools = screen.getByRole("group", { name: "Create tools" });
    expect(
      within(createTools).getByRole("button", { name: "Create event" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(createTools).getByRole("button", { name: "Create zone" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: "Create event" }),
    ).toHaveTextContent("");
    expect(screen.getByRole("button", { name: "Multiselect" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("changes only the visible selected mode", async () => {
    const user = userEvent.setup();
    render(<ToolModePicker />);

    await user.click(screen.getByRole("button", { name: "Multiselect" }));

    expect(
      screen.getByRole("button", { name: "Create event" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Multiselect" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("labels an icon tool without a persistent description", async () => {
    const user = userEvent.setup();
    render(<ToolModePicker />);

    await user.hover(screen.getByRole("button", { name: "Create event" }));

    expect(await screen.findByText("Create event")).toBeInTheDocument();
    expect(
      screen.queryByText("Create and edit events"),
    ).not.toBeInTheDocument();
  });

  it("clears temporary event, zone, and selection state when switching tools", async () => {
    const user = userEvent.setup();
    const draft = createGridEventDraft(
      timedGridSchedule(
        new Date("2026-08-13T09:00:00.000Z"),
        new Date("2026-08-13T10:00:00.000Z"),
      ),
      EventIdSchema.parse(createObjectIdString()),
      null,
    );
    draftActions.startGridDraft({ activity: "creating", draft });
    useZoneEditorStore.setState(
      {
        kind: "create",
        calendarId: CalendarIdSchema.parse(createObjectIdString()),
        start: new Date("2026-08-13T09:00:00.000Z"),
        end: new Date("2026-08-13T10:00:00.000Z"),
      },
      true,
    );
    calendarToolActions.setSelection({
      calendarId: null,
      start: new Date("2026-08-13T09:00:00.000Z"),
      end: new Date("2026-08-13T10:00:00.000Z"),
      kind: "multiselect",
    });
    calendarToolActions.setSelectedEventIds(["event-1"]);

    render(<ToolModePicker />);
    await user.click(screen.getByRole("button", { name: "Create zone" }));

    expect(useDraftStore.getState().gridDraft).toBeNull();
    expect(useZoneEditorStore.getState()).toEqual({ kind: "closed" });
    expect(useCalendarToolStore.getState()).toEqual({
      mode: "zone",
      selectedEventIds: [],
      selection: null,
    });
  });
});
