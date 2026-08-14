import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import dayjs from "@core/util/date/dayjs";
import { calendarToolActions } from "@web/calendar-tools/calendar-tool.store";
import { ALL_DAY_COLUMN_TINT_PERCENT } from "@web/grid/utils/allDayColumnTint.util";
import { TimedGrid } from "./TimedGrid";
import { afterEach, describe, expect, it } from "bun:test";

const today = dayjs("2026-04-24T12:00:00.000Z");

afterEach(() => {
  act(() => calendarToolActions.setMode("edit"));
});

describe("TimedGrid", () => {
  it("is reachable by Tab, not just by mouse click", async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type="button">Before</button>
        <TimedGrid
          eventsLayer={null}
          onMouseDown={() => {}}
          timedColumnsRef={() => {}}
          timedGridRef={() => {}}
          today={today}
          visibleDates={[{ date: today, key: "today" }]}
        />
      </div>,
    );

    const grid = screen.getByRole("region", { name: "Timed events grid" });

    await user.tab();
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();

    await user.tab();
    expect(grid).toHaveFocus();
  });

  it("applies the all-day tint CSS variable and wash on the day column", () => {
    const tint = "#0B8043";
    render(
      <TimedGrid
        eventsLayer={null}
        onMouseDown={() => {}}
        timedColumnsRef={() => {}}
        timedGridRef={() => {}}
        today={today}
        visibleDates={[
          {
            date: today,
            key: "today",
            allDayTintColor: tint,
            surfaceLabel: "Tinted day",
          },
        ]}
      />,
    );

    const column = screen.getByRole("columnheader", { name: "Tinted day" });
    expect(column.getAttribute("data-all-day-tint")).toBe("true");
    expect(column.style.getPropertyValue("--column-all-day-tint")).toBe(tint);
    // jsdom may normalize the hex inside color-mix to rgb(...).
    expect(column.style.backgroundColor).toContain("color-mix(in srgb,");
    expect(column.style.backgroundColor).toContain(
      `${ALL_DAY_COLUMN_TINT_PERCENT}%`,
    );
  });

  it("reserves the top drag surface for zone mode so selected events remain draggable", () => {
    const { container } = render(
      <TimedGrid
        eventsLayer={<button type="button">Selected event</button>}
        onMouseDown={() => {}}
        timedColumnsRef={() => {}}
        timedGridRef={() => {}}
        today={today}
        visibleDates={[{ date: today, key: "today" }]}
      />,
    );

    act(() => calendarToolActions.setMode("multiselect"));
    expect(
      container.querySelector("[data-calendar-tool-drag-surface]"),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Selected event" }),
    ).toBeVisible();

    act(() => calendarToolActions.setMode("zone"));
    expect(
      container.querySelector("[data-calendar-tool-drag-surface='zone']"),
    ).not.toBeNull();
  });
});
