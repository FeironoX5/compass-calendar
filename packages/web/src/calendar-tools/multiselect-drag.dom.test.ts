import { type GridEvent } from "@web/common/types/web.event.types";
import { formatEventDragDelay } from "./multiselect-drag.dom";
import { describe, expect, it } from "bun:test";

const event = (startDate: string): GridEvent =>
  ({
    _id: "event",
    endDate: startDate,
    isAllDay: false,
    startDate,
    title: "Event",
    user: "user",
  }) as GridEvent;

describe("formatEventDragDelay", () => {
  it("formats positive and negative drag offsets", () => {
    const source = event("2026-08-13T09:00:00.000Z");

    expect(
      formatEventDragDelay(source, event("2026-08-13T10:30:00.000Z")),
    ).toBe("+1h 30m");
    expect(
      formatEventDragDelay(source, event("2026-08-13T08:30:00.000Z")),
    ).toBe("−30m");
    expect(formatEventDragDelay(source, source)).toBeNull();
  });
});
