import { useMemo } from "react";
import { ZoneListQuerySchema } from "@core/types/zone.contracts";
import { CalendarToolSelectionBlock } from "@web/calendar-tools/CalendarToolSelectionBlock";
import {
  selectCalendarToolMode,
  selectCalendarToolSelectedEventIds,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";
import { useCalendarToolSelectionPreview } from "@web/calendar-tools/useCalendarToolSelectionPreview";
import {
  type CalendarCardIdentity,
  isGridEventInteractionReadOnly,
  resolveCalendarCardIdentity,
  resolveCalendarFocusColor,
  useCalendarLookup,
} from "@web/calendars/useCalendarLookup";
import { ID_GRID_EVENTS_TIMED } from "@web/common/constants/web.constants";
import { type GridEvent } from "@web/common/types/web.event.types";
import { toUTCOffset } from "@web/common/utils/datetime/web.date.util";
import { suppressedSeriesIdForDraft } from "@web/events/grid-event-draft.adapter";
import {
  mergeGridEventWithDraftOverlay,
  useGridDraftSchemaOverlay,
} from "@web/events/hooks/useGridDraftSchemaOverlay";
import { useWeekEventViewModel } from "@web/events/queries/useWeekEventsQuery";
import {
  selectDraftId,
  selectGridDraft,
  useDraftStore,
} from "@web/events/stores/draft.store";
import {
  createTimedEventLayout,
  type TimedDeckLayout,
} from "@web/grid/layout/timed-deck.layout";
import { useGridEventDraftHandlers } from "@web/views/Week/components/Grid/useGridEventDraftHandlers";
import { type Measurements_Grid } from "@web/views/Week/hooks/grid/useGridLayout";
import { type WeekProps } from "@web/views/Week/hooks/useWeek";
import {
  getWeekInteractionTargetAttributes,
  useWeekEventRegistrationRef,
} from "@web/views/Week/interaction/registry/week-event.registry";
import { isTimedEventInVisibleDays } from "@web/views/Week/util/week-window.util";
import { CalendarZoneBlocks } from "@web/zones/CalendarZoneBlocks";
import { useZonesQuery } from "@web/zones/zone.query";
import { GridEventMemo } from "../../Event/Grid/GridEvent/GridEvent";

interface Props {
  measurements: Measurements_Grid;
  weekProps: WeekProps;
}

export const MainGridEvents = ({ measurements, weekProps }: Props) => {
  const draftOverlay = useGridDraftSchemaOverlay();
  const {
    events: weekEvents,
    isPending: isLoadingWeekView,
    timedEvents,
  } = useWeekEventViewModel({
    startOfView: weekProps.query.startOfView,
    endOfView: weekProps.query.endOfView,
  });
  const draftId = useDraftStore(selectDraftId);
  const gridDraft = useDraftStore(selectGridDraft);
  const toolSelection = useCalendarToolSelectionPreview();
  const toolMode = useCalendarToolStore(selectCalendarToolMode);
  const selectedEventIds = useCalendarToolStore(
    selectCalendarToolSelectedEventIds,
  );
  const selectedEventIdSet = useMemo(
    () => new Set(selectedEventIds),
    [selectedEventIds],
  );
  const weekDays = weekProps.component.weekDays;
  const zoneRange = ZoneListQuerySchema.parse({
    start: toUTCOffset(weekProps.query.startOfView),
    end: toUTCOffset(weekProps.query.endOfView),
  });
  const { data: zones = [] } = useZonesQuery(zoneRange);
  // One lookup build for the whole list (packet 08 step 5) - not per card.
  const calendarLookup = useCalendarLookup();
  // While the user is actively changing a series' recurrence, its saved
  // sibling occurrences are stale (they reflect the rule before this edit) -
  // the draft's own recurring-preview cards are the live truth for the
  // series until the edit is saved or discarded. Null whenever recurrence
  // hasn't been touched, so unrelated edits/drags never hide anything.
  const suppressedSeriesId = suppressedSeriesIdForDraft(gridDraft);
  // The query covers the full week; only mount events for the visible window
  // so off-window events never land in the DOM or the interaction registry.
  const visibleTimedEvents = useMemo(
    () =>
      timedEvents.filter(
        (event) =>
          isTimedEventInVisibleDays(event, weekDays) &&
          !(event._id === draftId && draftOverlay?.isAllDay) &&
          !(
            suppressedSeriesId &&
            event.recurrence?.eventId === suppressedSeriesId &&
            event._id !== draftId
          ),
      ),
    [
      draftOverlay?.isAllDay,
      draftId,
      suppressedSeriesId,
      timedEvents,
      weekDays,
    ],
  );
  const timedEventItems = useMemo(
    () => createTimedEventLayout(visibleTimedEvents),
    [visibleTimedEvents],
  );
  // Resolved once per event here (not inside each card) and kept referentially
  // stable across renders where neither the events nor the calendars changed,
  // so GridEventMemo's per-card comparator doesn't over-invalidate.
  const timedEventItemsWithIdentity = useMemo(
    () =>
      timedEventItems.map((item) => ({
        ...item,
        calendarIdentity: resolveCalendarCardIdentity(
          calendarLookup,
          item.event,
        ),
        focusColor: resolveCalendarFocusColor(calendarLookup, item.event),
        // Read-only (unwritable calendar or busy content) events never
        // attach interaction attributes/registration below, so the drag/
        // resize engine can't find them as a target - blocked before any
        // optimistic state change (packet 08 step 8).
        isReadOnly: isGridEventInteractionReadOnly(calendarLookup, item.event),
      })),
    [timedEventItems, calendarLookup],
  );

  const { onEventKeyDown, onOpenReadOnlyDetails } =
    useGridEventDraftHandlers(weekEvents);

  return (
    <div id={ID_GRID_EVENTS_TIMED}>
      <CalendarZoneBlocks
        measurements={measurements}
        visibleDates={weekDays.map((date) => ({
          date,
          key: date.format("YYYY-MM-DD"),
        }))}
        zones={zones}
      />
      {toolSelection ? (
        <CalendarToolSelectionBlock
          measurements={measurements}
          selection={toolSelection}
          visibleDates={weekDays.map((date) => ({
            date,
            key: date.format("YYYY-MM-DD"),
          }))}
        />
      ) : null}
      {!isLoadingWeekView &&
        timedEventItemsWithIdentity.map(
          ({ deckLayout, event, calendarIdentity, focusColor, isReadOnly }) => {
            const isPlaceholder = event._id === draftId;
            const eventForDisplay = mergeGridEventWithDraftOverlay(
              event,
              draftOverlay,
            );
            // The placeholder can carry a live (dragging/resizing) calendarId
            // from the draft store; everything else reuses the stable,
            // list-level resolved identity above.
            const identityForDisplay = isPlaceholder
              ? resolveCalendarCardIdentity(calendarLookup, eventForDisplay)
              : calendarIdentity;
            const focusColorForDisplay = isPlaceholder
              ? resolveCalendarFocusColor(calendarLookup, eventForDisplay)
              : focusColor;

            return (
              <MainGridEventItem
                calendarIdentity={identityForDisplay}
                deckLayout={deckLayout}
                event={eventForDisplay}
                focusColor={focusColorForDisplay}
                isPlaceholder={isPlaceholder}
                isReadOnly={isReadOnly}
                isPointerInteractionEnabled={toolMode !== "zone"}
                isSelected={Boolean(
                  event._id && selectedEventIdSet.has(event._id),
                )}
                key={`initial-${event._id}`}
                measurements={measurements}
                onEventKeyDown={onEventKeyDown}
                onOpenReadOnlyDetails={onOpenReadOnlyDetails}
                weekProps={weekProps}
              />
            );
          },
        )}
    </div>
  );
};

interface MainGridEventItemProps {
  calendarIdentity: CalendarCardIdentity | null;
  deckLayout: TimedDeckLayout | null;
  event: GridEvent;
  focusColor: string | null;
  isPlaceholder: boolean;
  isPointerInteractionEnabled: boolean;
  isReadOnly: boolean;
  isSelected: boolean;
  measurements: Measurements_Grid;
  onEventKeyDown: (event: GridEvent) => void;
  onOpenReadOnlyDetails: (event: GridEvent) => void;
  weekProps: WeekProps;
}

const MainGridEventItem = ({
  calendarIdentity,
  deckLayout,
  event,
  focusColor,
  isPlaceholder,
  isPointerInteractionEnabled,
  isReadOnly,
  isSelected,
  measurements,
  onEventKeyDown,
  onOpenReadOnlyDetails,
  weekProps,
}: MainGridEventItemProps) => {
  // Stamp view-registry id attrs whenever the card has an id (saved, draft
  // placeholder, or read-only) so context menus / focus restore can resolve
  // it. Drag/resize stays gated via registry registration on saved writable
  // cards only.
  const hasEventIdentity = Boolean(event._id);
  const isRegisteredForDragResize =
    hasEventIdentity &&
    !isPlaceholder &&
    !isReadOnly &&
    isPointerInteractionEnabled;
  const registrationRef = useWeekEventRegistrationRef({
    eventId: event._id,
    eventType: "timed",
    isEnabled: isRegisteredForDragResize,
  });
  const interactionAttributes = useMemo(
    () =>
      hasEventIdentity
        ? getWeekInteractionTargetAttributes({
            eventId: event._id,
            eventType: "timed",
          })
        : undefined,
    [event._id, hasEventIdentity],
  );
  // Unregistered for drag/resize also means the interaction engine's own
  // click resolution never fires, so a read-only card would otherwise stop
  // being clickable - events must stay inspectable even when they can't be
  // mutated. Wiring the click straight to an "open" action bypasses the
  // engine entirely for this card, so it never becomes a drag/resize target
  // no matter how the pointer moves.
  const onEventMouseDown = isReadOnly
    ? (clickedEvent: GridEvent) => onOpenReadOnlyDetails(clickedEvent)
    : undefined;

  return (
    <GridEventMemo
      calendarIdentity={calendarIdentity}
      canResize={isSelected}
      deckLayout={deckLayout}
      displayMode={isPlaceholder ? "placeholder" : "saved"}
      event={event}
      focusColor={focusColor}
      interactionAttributes={interactionAttributes}
      isPointerInteractionEnabled={isPointerInteractionEnabled}
      measurements={measurements}
      isSelected={isSelected}
      onEventKeyDown={isReadOnly ? onOpenReadOnlyDetails : onEventKeyDown}
      onEventMouseDown={onEventMouseDown}
      ref={registrationRef}
      weekProps={weekProps}
    />
  );
};
