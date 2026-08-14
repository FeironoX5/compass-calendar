import { act, fireEvent, render, screen } from "@testing-library/react";
import dayjs from "@core/util/date/dayjs";
import { TIMED_EVENT_COLUMN_INSET } from "@web/grid/grid.constants";
import { getZonePosition } from "./CalendarZoneBlocks";
import { ZoneFrameHeader } from "./ZoneFrameHeader";
import { describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

const measurements = {
  allDayRow: null,
  colWidths: [200, 240],
  hourHeight: 60,
  mainGrid: null,
};

describe("ZoneFrameHeader", () => {
  it("renders a padded vertical sticky rail anchored at the zone start", () => {
    render(<ZoneFrameHeader color="#6366f1" label="Deep work" />);

    expect(screen.getByText("Deep work").parentElement).toHaveClass(
      "sticky",
      "left-0",
      "top-1",
      "px-2",
      "py-2",
      "[writing-mode:vertical-rl]",
    );
  });

  it("spans every calendar column representing the same day", () => {
    const date = dayjs("2026-08-14T00:00:00.000Z");
    const position = getZonePosition(
      {
        start: "2026-08-14T09:00:00.000Z",
        end: "2026-08-14T11:00:00.000Z",
      },
      measurements,
      [
        { date, key: "primary" },
        { date, key: "projects" },
      ],
    );

    expect(position.width).toBe(440 - TIMED_EVENT_COLUMN_INSET * 2);
  });

  it("moves the label into the hours gutter only after its zone top scrolls away", () => {
    render(
      <section aria-label="Timed events grid">
        <ZoneFrameHeader color="#6366f1" label="Deep work" zoneTop={100} />
      </section>,
    );
    const scrollRegion = screen.getByLabelText("Timed events grid");
    const header = screen.getByRole("button", {
      name: "Select zone: Deep work",
    });

    expect(header).not.toHaveClass("-translate-x-[calc(100%+6px)]");
    act(() => {
      scrollRegion.scrollTop = 101;
      fireEvent.scroll(scrollRegion);
    });
    expect(header).toHaveClass("-translate-x-[calc(100%+6px)]");
  });
});
