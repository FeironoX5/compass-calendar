import {
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpIcon,
} from "@phosphor-icons/react";
import { type FC, useState } from "react";
import dayjs from "@core/util/date/dayjs";
import { ShortcutHint } from "@web/components/Shortcuts/ShortcutHint";
import { useAppShortcutUp } from "@web/shortcuts/useAppShortcut";
import { formatEventStatus } from "./UpNextCard";
import { useUpNextEvent } from "./useUpNextEvent";

const MINUTES_BEFORE_START = 2;
const BANNER_CONTENT_ID = "bottom-toolbar-event-banner-content";

/**
 * Contextual event section shown above the bottom tool picker. Concurrent
 * events can be paged without hiding the others, and the section collapses to
 * a compact strip instead of being dismissed.
 */
export const UpNextBanner: FC = () => {
  const { now, openEventDetails, upNext, bannerEvents, isCurrentEvent } =
    useUpNextEvent();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string>();

  const isWithinWindow =
    Boolean(upNext) &&
    (isCurrentEvent ||
      dayjs(upNext?.startDate).diff(now, "minute", true) <=
        MINUTES_BEFORE_START);
  const selectedIndex = bannerEvents.findIndex(
    (event) => event._id === selectedEventId,
  );
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const activeEvent = bannerEvents[activeIndex];
  const conferenceUrl = activeEvent?.conference?.url;
  const hasMultipleEvents = bannerEvents.length > 1;

  const selectPrevious = () => {
    const previousIndex =
      activeIndex === 0 ? bannerEvents.length - 1 : activeIndex - 1;
    setSelectedEventId(bannerEvents[previousIndex]?._id);
  };
  const selectNext = () => {
    const nextIndex = (activeIndex + 1) % bannerEvents.length;
    setSelectedEventId(bannerEvents[nextIndex]?._id);
  };
  const openConference = () => {
    if (!conferenceUrl) return;
    window.open(conferenceUrl, "_blank", "noopener,noreferrer");
  };

  useAppShortcutUp(
    "N",
    () => openEventDetails("keyboardEdit", activeEvent?._id),
    {
      enabled: Boolean(activeEvent),
    },
  );
  useAppShortcutUp("V", openConference, {
    enabled: Boolean(conferenceUrl) && !isCollapsed,
  });
  useAppShortcutUp("Escape", () => setIsCollapsed(true), {
    enabled: !isCollapsed,
  });

  if (!isWithinWindow || !activeEvent) {
    return null;
  }

  const countdown = formatEventStatus(
    dayjs(activeEvent.startDate),
    dayjs(activeEvent.endDate),
    now,
    isCurrentEvent,
  );

  if (isCollapsed) {
    return (
      <section
        aria-label={isCurrentEvent ? "Events happening now" : "Upcoming event"}
        className="w-96 max-w-[calc(100vw-2rem)] border-border border-b"
      >
        <button
          aria-controls={BANNER_CONTENT_ID}
          aria-expanded="false"
          aria-label="Expand event banner"
          className="c-focus-ring flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-surface-overlay"
          onClick={() => setIsCollapsed(false)}
          type="button"
        >
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-accent"
          />
          <span className="font-medium text-accent">
            {isCurrentEvent ? "Now" : "Up next"}
          </span>
          <span className="min-w-0 flex-1 truncate text-text-muted">
            {hasMultipleEvents
              ? `${bannerEvents.length} concurrent events`
              : activeEvent.title}
          </span>
          <CaretUpIcon aria-hidden size={14} />
        </button>
        <div hidden id={BANNER_CONTENT_ID} />
      </section>
    );
  }

  return (
    <section
      aria-label={isCurrentEvent ? "Events happening now" : "Upcoming event"}
      className="flex w-96 max-w-[calc(100vw-2rem)] items-center gap-2.5 border-border border-b px-3 py-2.5"
    >
      <div
        className="flex min-w-0 flex-1 items-center gap-2.5"
        id={BANNER_CONTENT_ID}
      >
        <div aria-atomic="true" aria-live="polite" className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-text-muted text-xs">
            <span>{countdown}</span>
            {hasMultipleEvents && (
              <>
                <span aria-hidden>·</span>
                <span>
                  {activeIndex + 1} of {bannerEvents.length}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-1.5 shrink-0 rounded-full bg-accent"
            />
            <span className="truncate font-medium text-sm">
              {activeEvent.title}
            </span>
          </div>
        </div>

        {hasMultipleEvents && (
          <div className="flex shrink-0 items-center rounded-md border border-border bg-surface">
            <button
              aria-label="Previous current event"
              className="c-focus-ring rounded-l-md p-1.5 text-text-muted transition-colors hover:bg-surface-overlay hover:text-text"
              onClick={selectPrevious}
              type="button"
            >
              <CaretLeftIcon aria-hidden size={13} />
            </button>
            <span aria-hidden className="h-4 w-px bg-border" />
            <button
              aria-label="Next current event"
              className="c-focus-ring rounded-r-md p-1.5 text-text-muted transition-colors hover:bg-surface-overlay hover:text-text"
              onClick={selectNext}
              type="button"
            >
              <CaretRightIcon aria-hidden size={13} />
            </button>
          </div>
        )}

        <button
          className="c-focus-ring flex shrink-0 items-center gap-1.5 rounded-md bg-accent-secondary px-2 py-1.5 font-medium text-on-accent text-xs transition-colors hover:bg-accent-secondary-hover"
          onClick={
            conferenceUrl
              ? openConference
              : () => openEventDetails("gridClick", activeEvent._id)
          }
          type="button"
        >
          {conferenceUrl ? "Join" : "Open"}
          <ShortcutHint>{conferenceUrl ? "V" : "N"}</ShortcutHint>
        </button>
      </div>

      <button
        aria-controls={BANNER_CONTENT_ID}
        aria-expanded="true"
        aria-label="Collapse event banner"
        className="c-focus-ring shrink-0 rounded-md p-1.5 text-text-muted transition-colors hover:bg-surface-overlay hover:text-text"
        onClick={() => setIsCollapsed(true)}
        type="button"
      >
        <CaretDownIcon aria-hidden size={14} />
      </button>
    </section>
  );
};
