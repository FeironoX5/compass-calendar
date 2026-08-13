import { type GridEvent } from "@web/common/types/web.event.types";
import { type VisualPoint } from "@web/grid/interaction/types/timed-drag.types";

interface OriginalElementStyle {
  opacity: string;
  transform: string;
  transition: string;
  zIndex: string;
}

/** Moves the non-primary cards in a multiselect drag and restores them at end. */
export function createMultiselectDragDomController(
  resolveEventElement: (eventId: string) => HTMLElement | null,
) {
  const movedElements = new Map<HTMLElement, OriginalElementStyle>();

  const clear = () => {
    for (const [element, original] of movedElements) {
      element.style.opacity = original.opacity;
      element.style.transform = original.transform;
      element.style.transition = original.transition;
      element.style.zIndex = original.zIndex;
    }
    movedElements.clear();
  };

  const update = ({
    primaryEventId,
    selectedEventIds,
    transform,
  }: {
    primaryEventId: string;
    selectedEventIds: readonly string[];
    transform: VisualPoint;
  }) => {
    const activeElements = new Set<HTMLElement>();

    for (const eventId of selectedEventIds) {
      if (eventId === primaryEventId) continue;

      const element = resolveEventElement(eventId);
      if (!element) continue;

      activeElements.add(element);
      if (!movedElements.has(element)) {
        movedElements.set(element, {
          opacity: element.style.opacity,
          transform: element.style.transform,
          transition: element.style.transition,
          zIndex: element.style.zIndex,
        });
      }

      element.style.opacity = "0.82";
      element.style.transform = `translate3d(${transform.x}px, ${transform.y}px, 0)`;
      element.style.transition = "none";
      element.style.zIndex = "9999";
    }

    for (const [element, original] of movedElements) {
      if (activeElements.has(element)) continue;
      element.style.opacity = original.opacity;
      element.style.transform = original.transform;
      element.style.transition = original.transition;
      element.style.zIndex = original.zIndex;
      movedElements.delete(element);
    }
  };

  return { clear, update };
}

export function formatEventDragDelay(
  sourceEvent: GridEvent,
  movedEvent: GridEvent,
): string | null {
  const minutes = Math.round(
    (new Date(movedEvent.startDate).getTime() -
      new Date(sourceEvent.startDate).getTime()) /
      60_000,
  );
  if (minutes === 0) return null;

  const sign = minutes > 0 ? "+" : "−";
  const absoluteMinutes = Math.abs(minutes);
  if (absoluteMinutes < 60) return `${sign}${absoluteMinutes}m`;
  if (absoluteMinutes % 60 === 0) {
    return `${sign}${absoluteMinutes / 60}h`;
  }

  return `${sign}${Math.floor(absoluteMinutes / 60)}h ${absoluteMinutes % 60}m`;
}
