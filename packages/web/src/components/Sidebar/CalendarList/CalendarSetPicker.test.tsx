import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMockCalendar } from "@web/__tests__/utils/factories/calendar.factory";
import { readCalendarSets } from "@web/calendars/calendar-sets.storage";
import {
  isCalendarHidden,
  readHiddenCalendarIds,
} from "@web/calendars/calendar-visibility.storage";
import { setCalendarVisibility } from "@web/calendars/calendar-visibility.store";
import { CalendarSetPicker } from "./CalendarSetPicker";
import { describe, expect, it } from "bun:test";

describe("CalendarSetPicker", () => {
  it("saves the current selection, switches away and back, then deletes it", async () => {
    const user = userEvent.setup();
    const work = createMockCalendar({ name: "Work" });
    const personal = createMockCalendar({ name: "Personal" });
    expect(setCalendarVisibility(personal.id, false)).toBe(true);

    render(<CalendarSetPicker calendars={[work, personal]} />);

    expect(screen.getByRole("combobox", { name: "Calendar set" })).toHaveValue(
      "custom",
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save current calendars as a set",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Calendar set name" }),
      "Focus",
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(readCalendarSets()).toHaveLength(1);
    expect(readCalendarSets()[0]).toMatchObject({
      name: "Focus",
      calendarIds: [work.id],
    });
    expect(screen.getByRole("option", { name: "Focus" })).toHaveProperty(
      "selected",
      true,
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Calendar set" }),
      "all",
    );
    expect(readHiddenCalendarIds().size).toBe(0);
    expect(screen.getByRole("combobox", { name: "Calendar set" })).toHaveValue(
      "all",
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Calendar set" }),
      screen.getByRole("option", { name: "Focus" }),
    );
    expect(isCalendarHidden(work.id)).toBe(false);
    expect(isCalendarHidden(personal.id)).toBe(true);

    await user.click(
      screen.getByRole("button", { name: "Delete Focus calendar set" }),
    );
    expect(readCalendarSets()).toEqual([]);
    expect(screen.queryByRole("option", { name: "Focus" })).toBeNull();
    expect(screen.getByRole("combobox", { name: "Calendar set" })).toHaveValue(
      "custom",
    );
  });

  it("validates empty and duplicate names without replacing a saved set", async () => {
    const user = userEvent.setup();
    const work = createMockCalendar({ name: "Work" });
    const personal = createMockCalendar({ name: "Personal" });
    expect(setCalendarVisibility(personal.id, false)).toBe(true);

    render(<CalendarSetPicker calendars={[work, personal]} />);

    await user.click(
      screen.getByRole("button", {
        name: "Save current calendars as a set",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      screen.getByText("Enter a name for this calendar set."),
    ).toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: "Calendar set name" }),
      "Focus",
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    act(() => {
      expect(setCalendarVisibility(personal.id, true)).toBe(true);
    });
    await user.click(
      screen.getByRole("button", {
        name: "Save current calendars as a set",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Calendar set name" }),
      "focus",
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      screen.getByText("A calendar set with this name already exists."),
    ).toBeInTheDocument();
    expect(readCalendarSets()).toHaveLength(1);
  });
});
