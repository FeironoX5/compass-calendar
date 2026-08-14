import { render, screen } from "@testing-library/react";
import dayjs from "@core/util/date/dayjs";
import { CalendarToolSelectionBlock } from "./CalendarToolSelectionBlock";
import { describe, expect, it } from "bun:test";

const measurements = {
  allDayRow: null,
  colWidths: [320],
  hourHeight: 60,
  mainGrid: {
    bottom: 1_440,
    height: 1_440,
    left: 0,
    right: 320,
    top: 0,
    width: 320,
    x: 0,
    y: 0,
  },
};

describe("CalendarToolSelectionBlock", () => {
  it("renders a zone frame with a minimal vertical header", () => {
    render(
      <CalendarToolSelectionBlock
        measurements={measurements}
        selection={{
          calendarId: null,
          start: new Date("2026-08-13T09:00:00.000Z"),
          end: new Date("2026-08-13T10:30:00.000Z"),
          kind: "zone",
        }}
        visibleDates={[
          {
            date: dayjs("2026-08-13T00:00:00.000Z"),
            key: "2026-08-13",
          },
        ]}
      />,
    );

    const preview = screen.getByRole("status", { name: "New zone" });
    expect(preview).toHaveAttribute("data-calendar-tool-selection", "zone");
    expect(preview).toHaveTextContent("New zone");
    expect(preview).toHaveClass("overflow-visible");
    expect(preview).not.toHaveTextContent("9 - 10:30 AM");
  });
});
