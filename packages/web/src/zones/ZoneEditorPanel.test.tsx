import userEvent from "@testing-library/user-event";
import {
  CalendarIdSchema,
  DateTimeSchema,
  ZoneIdSchema,
} from "@core/types/domain-primitives";
import { ZoneSchema } from "@core/types/zone.contracts";
import {
  cleanup,
  render,
  screen,
  waitFor,
} from "@web/__tests__/__mocks__/mock.render";
import { ZoneEditorPanel } from "./ZoneEditorPanel";
import {
  selectIsZoneEditorOpen,
  useZoneEditorStore,
  zoneEditorActions,
} from "./zone-editor.store";
import { afterEach, describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

const calendarId = CalendarIdSchema.parse("aaaaaaaaaaaaaaaaaaaaaaaa");

afterEach(() => {
  cleanup();
  zoneEditorActions.close();
});

describe("ZoneEditorPanel", () => {
  it("renders zone editing with a multiline name in the event-sidebar form structure", () => {
    zoneEditorActions.create({
      kind: "create",
      calendarId,
      start: new Date("2026-05-12T09:00:00.000Z"),
      end: new Date("2026-05-12T10:00:00.000Z"),
    });

    render(<ZoneEditorPanel />);

    expect(screen.getByRole("form", { name: "New zone" })).toBeInTheDocument();
    const name = screen.getByRole("textbox", { name: "Zone name" });
    expect(name.tagName).toBe("TEXTAREA");
    expect(name).toHaveAttribute("rows", "1");
    expect(name).toHaveClass("whitespace-pre-wrap", "break-words");
    expect(name).toHaveValue("Focus zone");
    expect(
      screen.getByRole("group", { name: "Zone schedule" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Zone color" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("keeps line breaks in a zone name", async () => {
    const user = userEvent.setup();
    zoneEditorActions.create({
      kind: "create",
      calendarId,
      start: new Date("2026-05-12T09:00:00.000Z"),
      end: new Date("2026-05-12T10:00:00.000Z"),
    });
    render(<ZoneEditorPanel />);
    const name = screen.getByRole("textbox", { name: "Zone name" });

    await user.clear(name);
    await user.type(name, "Deep work{Enter}No interruptions");

    expect(name).toHaveValue("Deep work\nNo interruptions");
    expect(selectIsZoneEditorOpen(useZoneEditorStore.getState())).toBe(true);
  });

  it("closes a new zone editor on Escape", async () => {
    const user = userEvent.setup();
    zoneEditorActions.create({
      kind: "create",
      calendarId,
      start: new Date("2026-05-12T09:00:00.000Z"),
      end: new Date("2026-05-12T10:00:00.000Z"),
    });
    render(<ZoneEditorPanel />);

    await user.keyboard("{Escape}");

    expect(selectIsZoneEditorOpen(useZoneEditorStore.getState())).toBe(false);
  });

  it("confirms before discarding edits to an existing zone", async () => {
    const user = userEvent.setup();
    zoneEditorActions.edit(
      ZoneSchema.parse({
        id: ZoneIdSchema.parse("bbbbbbbbbbbbbbbbbbbbbbbb"),
        calendarId,
        title: "Deep work",
        color: "indigo",
        schedule: {
          kind: "timed",
          start: DateTimeSchema.parse("2026-05-12T09:00:00.000Z"),
          end: DateTimeSchema.parse("2026-05-12T10:00:00.000Z"),
          timeZone: "UTC",
        },
        recurrence: { kind: "single" },
        createdAt: DateTimeSchema.parse("2026-05-01T00:00:00.000Z"),
        updatedAt: null,
      }),
    );
    render(<ZoneEditorPanel />);
    const name = screen.getByRole("textbox", { name: "Zone name" });
    await user.clear(name);
    await user.type(name, "Changed zone");

    await user.keyboard("{Escape}");

    expect(
      screen.getByRole("dialog", { name: "Discard unsaved changes?" }),
    ).toBeInTheDocument();
    expect(selectIsZoneEditorOpen(useZoneEditorStore.getState())).toBe(true);

    await user.click(screen.getByRole("button", { name: "Discard" }));
    await waitFor(() => {
      expect(selectIsZoneEditorOpen(useZoneEditorStore.getState())).toBe(false);
    });
  });
});
