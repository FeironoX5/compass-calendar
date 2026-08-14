import { getCurrentTimeFormat } from "@web/auth/state/user-metadata.store";
import { formatEventDragDelay } from "@web/calendar-tools/multiselect-drag.dom";
import { ZIndex } from "@web/common/constants/web.constants";
import { type GridEvent } from "@web/common/types/web.event.types";
import { getTimesLabel } from "@web/common/utils/datetime/web.date.util";
import {
  GRID_EVENT_TIME_LABEL_FONT_SIZE,
  GRID_EVENT_TIME_LABEL_OPACITY,
} from "@web/grid/grid.constants";
import { viewInteractionAttributeNames } from "@web/grid/interaction/view-event-registry";
import { createDraftEventClone } from "@web/interaction/dom/draft-event.clone";
import { type FloatingDraftEventMount } from "@web/interaction/interaction.adapter.types";

// A new grid view (beyond Day/Week) that adopts createViewInteractionRegistry
// needs its name added here too, or its interaction attributes will leak
// into the draft-event clone.
const DRAFT_CLONE_STRIPPED_ATTRIBUTES = [
  viewInteractionAttributeNames("day"),
  viewInteractionAttributeNames("week"),
].flatMap(({ idAttribute, typeAttribute }) => [idAttribute, typeAttribute]);

export const EVENT_CONTENT_ATTRIBUTE = "data-calendar-event-content";
export const EVENT_CONTENT_SELECTOR = `[${EVENT_CONTENT_ATTRIBUTE}='true']`;
export const EVENT_RESIZE_HANDLE_ATTRIBUTE =
  "data-calendar-event-resize-handle";
export const EVENT_TIME_LABEL_ATTRIBUTE = "data-calendar-event-time-label";
export const EVENT_TIME_LABEL_SELECTOR = `[${EVENT_TIME_LABEL_ATTRIBUTE}='true']`;
export const EVENT_DELAY_LABEL_ATTRIBUTE = "data-calendar-event-delay-label";

export type ResizeEdge = "endDate" | "startDate";

export const getResizeHandleEdge = (
  event: Pick<PointerEvent, "target">,
): ResizeEdge | null => {
  const pointerTarget = event.target instanceof Element ? event.target : null;
  const handle = pointerTarget?.closest<HTMLElement>(
    `[${EVENT_RESIZE_HANDLE_ATTRIBUTE}]`,
  );
  const edge = handle?.getAttribute(EVENT_RESIZE_HANDLE_ATTRIBUTE);

  return isResizeEdge(edge) ? edge : null;
};

export const updateDraftEventTimeLabel = (
  node: HTMLElement,
  event: GridEvent,
) => {
  if (!event.startDate || !event.endDate) {
    return;
  }

  const timeLabel = getOrCreateDraftEventTimeLabel(node);

  timeLabel.removeAttribute("aria-hidden");
  timeLabel.classList.remove("opacity-0");
  timeLabel.style.display = "block";
  timeLabel.textContent = getTimesLabel(
    event.startDate,
    event.endDate,
    getCurrentTimeFormat(),
  );
};

export const updateDraftEventDelayLabel = (
  node: HTMLElement,
  sourceEvent: GridEvent,
  movedEvent: GridEvent,
) => {
  const delay = formatEventDragDelay(sourceEvent, movedEvent);
  const existing = node.querySelector<HTMLElement>(
    `[${EVENT_DELAY_LABEL_ATTRIBUTE}='true']`,
  );

  if (!delay) {
    existing?.remove();
    return;
  }

  const label = existing ?? document.createElement("span");
  if (!existing) {
    label.setAttribute(EVENT_DELAY_LABEL_ATTRIBUTE, "true");
    label.style.position = "absolute";
    label.style.top = "4px";
    label.style.right = "4px";
    label.style.zIndex = `${ZIndex.LAYER_4}`;
    label.style.padding = "1px 5px";
    label.style.borderRadius = "999px";
    label.style.background =
      "color-mix(in srgb, var(--background) 80%, transparent)";
    label.style.color = "var(--text)";
    label.style.fontSize = "11px";
    label.style.fontWeight = "700";
    label.style.lineHeight = "16px";
    label.style.whiteSpace = "nowrap";
    node.append(label);
  }
  label.textContent = delay;
};

/**
 * Drops the time label off a ghost that is over the all-day row. The label is
 * added lazily by updateDraftEventTimeLabel above and then persists on
 * the clone, so a timed event dragged up into the all-day row would otherwise
 * keep showing the times it is about to lose.
 */
export const hideDraftEventTimeLabel = (node: HTMLElement) => {
  const label = node.querySelector<HTMLElement>(EVENT_TIME_LABEL_SELECTOR);

  if (label) {
    label.style.display = "none";
  }
};

export const createDraftEventMount = ({
  cursor,
  source,
}: {
  cursor?: string;
  source: HTMLElement;
}): FloatingDraftEventMount => {
  const rect = source.getBoundingClientRect();
  const clone = createDraftEventClone(source);

  for (const element of [clone, ...clone.querySelectorAll<HTMLElement>("*")]) {
    for (const attribute of DRAFT_CLONE_STRIPPED_ATTRIBUTES) {
      element.removeAttribute(attribute);
    }
    element.style.animation = "none";
    element.style.transition = "none";
  }

  return {
    clone,
    cursor,
    rect: {
      height: rect.height,
      left: rect.left,
      top: rect.top,
      width: rect.width,
    },
  };
};

const getOrCreateDraftEventTimeLabel = (node: HTMLElement) => {
  const existing = node.querySelector<HTMLElement>(EVENT_TIME_LABEL_SELECTOR);

  if (existing) {
    return existing;
  }

  const label = document.createElement("span");

  label.setAttribute(EVENT_TIME_LABEL_ATTRIBUTE, "true");
  label.style.fontSize = GRID_EVENT_TIME_LABEL_FONT_SIZE;
  label.style.opacity = GRID_EVENT_TIME_LABEL_OPACITY;
  label.style.whiteSpace = "nowrap";
  label.style.position = "relative";
  label.style.zIndex = `${ZIndex.LAYER_3}`;

  const parent = getDraftEventTimeLabelParent(node);
  const resizeHandle = getFirstDirectResizeHandle(parent);

  parent.insertBefore(label, resizeHandle);

  return label;
};

// Match on the content container explicitly. Selecting it by "first child that
// isn't a SPAN" instead lands on the calendar accent bar, a 3px-wide absolutely
// positioned div, whenever the event carries a calendar identity — which
// renders the label squished against the card's left edge.
const getDraftEventTimeLabelParent = (node: HTMLElement) =>
  node.querySelector<HTMLElement>(EVENT_CONTENT_SELECTOR) ?? node;

const getFirstDirectResizeHandle = (node: HTMLElement) => {
  for (const child of node.children) {
    if (
      child instanceof HTMLElement &&
      child.hasAttribute(EVENT_RESIZE_HANDLE_ATTRIBUTE)
    ) {
      return child;
    }
  }

  return null;
};

const isResizeEdge = (edge: string | null | undefined): edge is ResizeEdge =>
  edge === "startDate" || edge === "endDate";
