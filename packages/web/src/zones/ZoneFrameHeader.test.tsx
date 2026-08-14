import { render, screen } from "@testing-library/react";
import dayjs from "@core/util/date/dayjs";
import { Z_INDEX_FLOATING_MENU } from "@web/common/constants/web.constants";
import { GRID_MARGIN_LEFT } from "@web/grid/grid.constants";
import { getZonePosition } from "./CalendarZoneBlocks";
import {
  getZoneHeaderBorderWidth,
  ZoneFrameHeader,
  ZoneInlineHeader,
} from "./ZoneFrameHeader";
import { describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

const measurements = {
  allDayRow: null,
  colWidths: [200, 240],
  hourHeight: 60,
  mainGrid: null,
};

describe("ZoneFrameHeader", () => {
  it("derives one logical device pixel from the display scale", () => {
    expect(getZoneHeaderBorderWidth(1.8)).toBe(0.556);
    expect(getZoneHeaderBorderWidth(1)).toBe(1);
  });

  it("renders a borderless folder header in its assigned gutter lane", () => {
    render(
      <ZoneFrameHeader
        color="#6366f1"
        label="Deep work"
        laneOffset={72}
        laneWidth={96}
      />,
    );

    const header = screen.getByRole("button", {
      name: "Select zone: Deep work",
    });
    expect(header).toHaveClass("absolute", "inset-y-0", "items-start");
    expect(header).not.toHaveClass("border");
    expect(header.style.bottom).toBe("-1.5px");
    expect(header.style.right).toBe("100%");
    expect(header.style.top).toBe("0px");
    expect(header.style.width).toBe("168px");

    const rectangle = header.querySelector<HTMLElement>(
      "[data-zone-header-rectangle]",
    );
    const folder = screen.getByText("Deep work").parentElement;
    expect(rectangle).toHaveClass("border-y", "border-l", "border-solid");
    expect(rectangle).not.toHaveClass("border-r");
    expect(rectangle?.style.backgroundColor).toContain("color-mix");
    expect(rectangle?.style.backgroundImage).toBe("");
    expect(rectangle?.style.top).toBe("-0.5px");
    expect(rectangle?.style.bottom).toBe("1px");
    expect(rectangle?.style.borderColor).toBe("rgb(99, 102, 241)");
    expect(rectangle?.style.width).toBe("148px");
    expect(rectangle?.style.zIndex).toBe("14");
    expect(rectangle).not.toHaveClass("rounded-l-xs");
    expect(folder?.style.backgroundColor).toBe("rgb(99, 102, 241)");
    expect(folder?.style.maxHeight).toBe("100%");
    expect(folder?.style.paddingBlock).toBe("");
    expect(folder?.style.top).toBe("0px");
    expect(folder?.style.transform).toBe("translateY(-1px)");
    expect(folder?.style.width).toBe("20px");
    expect(folder?.style.zIndex).toBe("20");
    expect(Number(folder?.style.zIndex)).toBeLessThan(Z_INDEX_FLOATING_MENU);
    expect(folder).toHaveClass(
      "sticky",
      "items-center",
      "justify-center",
      "h-max",
      "rounded-l-xs",
      "py-2.5",
    );
    expect(screen.getByText("Deep work")).toHaveClass(
      "[writing-mode:vertical-rl]",
    );
    expect(folder).not.toHaveClass("shadow-sm");
  });

  it("places wider bridge rectangles below shorter ones", () => {
    render(
      <>
        <ZoneFrameHeader color="#6366f1" label="Near" laneWidth={28} />
        <ZoneFrameHeader
          color="#6366f1"
          label="Far"
          laneOffset={28}
          laneWidth={28}
        />
      </>,
    );

    const nearRectangle = screen
      .getByRole("button", { name: "Select zone: Near" })
      .querySelector<HTMLElement>("[data-zone-header-rectangle]");
    const farRectangle = screen
      .getByRole("button", { name: "Select zone: Far" })
      .querySelector<HTMLElement>("[data-zone-header-rectangle]");

    expect(Number(farRectangle?.style.zIndex)).toBeLessThan(
      Number(nearRectangle?.style.zIndex),
    );
  });

  it("renders a compact horizontal title inside non-Day zone bodies", () => {
    render(<ZoneInlineHeader color="#6366f1" label="Deep work" />);

    const header = screen.getByRole("button", {
      name: "Select zone: Deep work",
    });
    expect(header).toHaveClass(
      "absolute",
      "top-0.5",
      "left-1",
      "text-[10px]",
      "truncate",
    );
    expect(header).not.toHaveClass("[writing-mode:vertical-rl]");
  });

  it("spans every calendar column with no horizontal inset", () => {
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

    expect(position.left).toBe(GRID_MARGIN_LEFT);
    expect(position.width).toBe(440);
  });

  it("uses the full width of a single calendar column", () => {
    const date = dayjs("2026-08-14T00:00:00.000Z");
    const position = getZonePosition(
      {
        start: "2026-08-14T09:00:00.000Z",
        end: "2026-08-14T11:00:00.000Z",
      },
      { ...measurements, colWidths: [200] },
      [{ date, key: "primary" }],
    );

    expect(position.left).toBe(GRID_MARGIN_LEFT);
    expect(position.width).toBe(200);
  });
});
