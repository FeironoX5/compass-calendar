import {
  type CalendarToolTarget,
  canResizeCalendarToolTarget,
  getCalendarToolClickAction,
  getCalendarToolDragAction,
} from "./calendar-tool.interaction-policy";
import { describe, expect, it } from "bun:test";

const targets: CalendarToolTarget[] = ["empty", "event", "zone", "zone-header"];

describe("calendar tool interaction policy", () => {
  it("makes event mode ignore zones and own only events", () => {
    expect(
      targets.map((target) => getCalendarToolClickAction("edit", target)),
    ).toEqual(["create-event", "select-event", "create-event", "create-event"]);
    expect(
      targets.map((target) => getCalendarToolDragAction("edit", target)),
    ).toEqual(["create-event", "drag-event", "create-event", "create-event"]);
  });

  it("makes zone mode ignore events and own only zones", () => {
    expect(
      targets.map((target) => getCalendarToolClickAction("zone", target)),
    ).toEqual(["create-zone", "create-zone", "select-zone", "select-zone"]);
    expect(
      targets.map((target) => getCalendarToolDragAction("zone", target)),
    ).toEqual(["create-zone", "create-zone", "drag-zone", "drag-zone"]);
  });

  it("selects events by body and zones only by header in selection mode", () => {
    expect(
      targets.map((target) =>
        getCalendarToolClickAction("multiselect", target),
      ),
    ).toEqual([
      "clear-selection",
      "select-event",
      "clear-selection",
      "select-zone",
    ]);
    expect(
      targets.map((target) => getCalendarToolDragAction("multiselect", target)),
    ).toEqual([
      "marquee-events",
      "drag-event",
      "marquee-events",
      "marquee-events",
    ]);
  });

  it("exposes resize handles only for selected targets owned by the mode", () => {
    expect(
      canResizeCalendarToolTarget({
        isSelected: false,
        mode: "edit",
        target: "event",
      }),
    ).toBe(false);
    expect(
      canResizeCalendarToolTarget({
        isSelected: true,
        mode: "edit",
        target: "event",
      }),
    ).toBe(true);
    expect(
      canResizeCalendarToolTarget({
        isSelected: true,
        mode: "edit",
        target: "zone",
      }),
    ).toBe(false);
    expect(
      canResizeCalendarToolTarget({
        isSelected: true,
        mode: "zone",
        target: "zone",
      }),
    ).toBe(true);
    expect(
      canResizeCalendarToolTarget({
        isSelected: true,
        mode: "zone",
        target: "event",
      }),
    ).toBe(false);
    expect(
      canResizeCalendarToolTarget({
        isSelected: true,
        mode: "multiselect",
        target: "event",
      }),
    ).toBe(true);
    expect(
      canResizeCalendarToolTarget({
        isSelected: true,
        mode: "multiselect",
        target: "zone",
      }),
    ).toBe(true);
  });
});
