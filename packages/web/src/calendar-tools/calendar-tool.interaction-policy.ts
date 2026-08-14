import { type CalendarToolMode } from "./calendar-tool.store";

export type CalendarToolTarget = "empty" | "event" | "zone" | "zone-header";

export type CalendarToolPointerAction =
  | "clear-selection"
  | "create-event"
  | "create-zone"
  | "drag-event"
  | "drag-zone"
  | "marquee-events"
  | "select-event"
  | "select-zone";

export function getCalendarToolClickAction(
  mode: CalendarToolMode,
  target: CalendarToolTarget,
): CalendarToolPointerAction {
  if (mode === "edit") {
    return target === "event" ? "select-event" : "create-event";
  }

  if (mode === "zone") {
    return target === "zone" || target === "zone-header"
      ? "select-zone"
      : "create-zone";
  }

  if (target === "event") return "select-event";
  if (target === "zone-header") return "select-zone";
  return "clear-selection";
}

export function getCalendarToolDragAction(
  mode: CalendarToolMode,
  target: CalendarToolTarget,
): CalendarToolPointerAction {
  if (mode === "edit") {
    return target === "event" ? "drag-event" : "create-event";
  }

  if (mode === "zone") {
    return target === "zone" || target === "zone-header"
      ? "drag-zone"
      : "create-zone";
  }

  return target === "event" ? "drag-event" : "marquee-events";
}

export function canResizeCalendarToolTarget({
  isSelected,
  mode,
  target,
}: {
  isSelected: boolean;
  mode: CalendarToolMode;
  target: "event" | "zone";
}) {
  if (!isSelected) return false;
  if (mode === "multiselect") return true;
  return (
    (mode === "edit" && target === "event") ||
    (mode === "zone" && target === "zone")
  );
}
